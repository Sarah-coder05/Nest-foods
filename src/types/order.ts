import type { Kobo } from "./money";

export type OrderChannel = "online" | "shop" | "whatsapp";

export type OrderStatus =
  | "received"
  | "confirmed"
  | "packed"
  | "out_for_delivery"
  | "ready_for_pickup"
  | "completed"
  | "cancelled";

export type PaymentMethod =
  // Shop
  | "cash"
  | "pos_card"
  | "bank_transfer"
  // Online
  | "paystack"
  | "transfer_with_proof"
  | "pay_on_delivery";

export type FulfilmentMethod = "delivery" | "pickup";

/** One line in an order: either a single product size or a wholesale package. */
export type OrderItem =
  | {
      kind: "product";
      productId: string;
      name: string;
      quantity: number;
      unitPriceKobo: Kobo;
      lineTotalKobo: Kobo;
    }
  | {
      kind: "package";
      packageId: string;
      name: string;
      quantity: number;
      /** The tier price that applied for this quantity. */
      unitPriceKobo: Kobo;
      lineTotalKobo: Kobo;
    };

export interface Order {
  id: string;
  /** Human-friendly order number shown to the customer, for example "NF-10234". */
  number: string;
  channel: OrderChannel;
  customerId: string | null;
  customerName: string;
  customerPhone: string;
  items: OrderItem[];
  subtotalKobo: Kobo;
  discountCode: string | null;
  discountKobo: Kobo;
  fulfilment: FulfilmentMethod;
  deliveryAreaId: string | null;
  deliveryAddress: string | null;
  deliveryFeeKobo: Kobo;
  totalKobo: Kobo;
  paymentMethod: PaymentMethod;
  status: OrderStatus;
  /** Staff member who recorded the sale. Null for online orders. */
  staffId: string | null;
  createdAt: string;
  /** Set when an admin voids the sale. Voided orders are never deleted. */
  voided: { reason: string; byStaffId: string; at: string } | null;
}
