import type { FulfilmentMethod, OrderChannel, OrderStatus, PaymentMethod } from "@/types";
import type { CartLine, Catalog } from "@/lib/pricing/cart";

export const channelLabel: Record<OrderChannel, string> = {
  online: "Online",
  shop: "Shop",
  whatsapp: "WhatsApp",
};

export const paymentLabel: Record<PaymentMethod, string> = {
  cash: "Cash",
  pos_card: "Moniepoint POS",
  bank_transfer: "Bank transfer",
  paystack: "Paystack",
  transfer_with_proof: "Transfer with proof",
  pay_on_delivery: "Pay on delivery",
};

/** Short description of what was bought, for example "2 × 2L, 1 × 1L" or "1 dozen 2L". */
export function itemSummary(lines: CartLine[], catalog: Catalog): string {
  return lines
    .map((line) => {
      if (line.kind === "product") {
        const p = catalog.products.find((x) => x.id === line.id);
        return p ? `${line.quantity} × ${p.sizeLitres}L` : null;
      }
      const pkg = catalog.packages.find((x) => x.id === line.id);
      if (!pkg) return null;
      const p = catalog.products.find((x) => x.id === pkg.productId);
      const size = p ? `${p.sizeLitres}L` : "";
      return pkg.unitsPerPackage === 1
        ? `${line.quantity} × ${size} ${pkg.unitName.singular}`
        : `${line.quantity} ${pkg.unitName.singular} ${size}`;
    })
    .filter(Boolean)
    .join(", ");
}

/** What the customer sees for each order status. */
export const statusLabel: Record<OrderStatus, string> = {
  received: "Received",
  confirmed: "Confirmed",
  packed: "Packed",
  out_for_delivery: "Out for delivery",
  ready_for_pickup: "Ready for pickup",
  completed: "Completed",
  cancelled: "Cancelled",
};

/**
 * The steps an order goes through, in order. Delivery orders go
 * "Out for delivery"; pickup orders become "Ready for pickup".
 */
export function orderSteps(fulfilment: FulfilmentMethod): OrderStatus[] {
  return [
    "received",
    "confirmed",
    "packed",
    fulfilment === "delivery" ? "out_for_delivery" : "ready_for_pickup",
    "completed",
  ];
}
