import "server-only";
import type { FulfilmentMethod, Kobo, OrderStatus } from "@/types";
import { priceCart } from "@/lib/pricing/cart";
import { itemSummary } from "@/lib/orders";
import { toWhatsAppNumber } from "@/lib/whatsapp";
import { getCatalog } from "./admin";
import { sampleOrders } from "./sample/admin";

/**
 * What a customer may see about their own order. Deliberately leaves out
 * staff, payment notes, customer type and anything else internal.
 */
export interface TrackedOrder {
  number: string;
  status: OrderStatus;
  fulfilment: FulfilmentMethod;
  deliveryArea: string | null;
  items: string;
  totalKobo: Kobo;
}

/** "nf 1044", "NF-1044" and "1044" all become "NF-1044". */
export function normaliseOrderNumber(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  return digits ? `NF-${digits}` : "";
}

/**
 * Find an order by its number AND the phone number it was placed with, so
 * nobody can look up someone else's order by guessing numbers.
 * Returns null when either doesn't match.
 */
export async function findOrderForCustomer(
  rawNumber: string,
  rawPhone: string,
): Promise<TrackedOrder | null> {
  const number = normaliseOrderNumber(rawNumber);
  const phone = toWhatsAppNumber(rawPhone);
  if (!number || !phone) return null;

  const order = sampleOrders.find(
    (o) => o.number === number && toWhatsAppNumber(o.customerPhone) === phone,
  );
  if (!order) return null;

  const catalog = await getCatalog();
  return {
    number: order.number,
    status: order.status,
    fulfilment: order.fulfilment,
    deliveryArea: order.deliveryArea,
    items: itemSummary(order.lines, catalog),
    totalKobo: priceCart(order.lines, catalog).subtotalKobo,
  };
}
