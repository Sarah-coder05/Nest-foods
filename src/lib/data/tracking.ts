import "server-only";
import type { FulfilmentMethod, Kobo, OrderStatus } from "@/types";
import { isId } from "@/lib/pricing/cart";
import { createAdminClient } from "@/lib/supabase/admin";
import { toWhatsAppNumber } from "@/lib/whatsapp";

/*
 * What customers may see about their own order. Read with the server's key
 * (customers have no login), so every query here must be narrowed to one
 * order the customer has proved is theirs, and must leave out staff, cost
 * and internal notes.
 */

/** What a customer may see about their own order. */
export interface TrackedOrder {
  number: string;
  status: OrderStatus;
  fulfilment: FulfilmentMethod;
  deliveryArea: string | null;
  items: string;
  totalKobo: Kobo;
}

/** The customer's own order page (reached with the secret link from checkout). */
export interface CustomerOrder extends TrackedOrder {
  customerName: string;
  deliveryAddress: string | null;
  lines: { name: string; quantity: number; lineTotalKobo: Kobo }[];
  subtotalKobo: Kobo;
  deliveryFeeKobo: Kobo;
  paid: boolean;
  proofSent: boolean;
}

const FIELDS =
  "number, status, fulfilment, customer_name, delivery_address, subtotal_kobo, delivery_fee_kobo, total_kobo, " +
  "transfer_proof_at, voided_at, delivery_area:delivery_area_id(name), order_items(name, quantity, line_total_kobo), payments(id)";

interface Row {
  number: string;
  status: OrderStatus;
  fulfilment: FulfilmentMethod;
  customer_name: string;
  delivery_address: string | null;
  subtotal_kobo: number;
  delivery_fee_kobo: number;
  total_kobo: number;
  transfer_proof_at: string | null;
  voided_at: string | null;
  delivery_area: { name: string } | null;
  order_items: { name: string; quantity: number; line_total_kobo: number }[];
  payments: { id: string }[];
}

/** "Pure palm oil, 2L" → "2L". */
function shortName(name: string): string {
  return name.replace(/^Pure palm oil,\s*/i, "");
}

function toCustomerOrder(r: Row): CustomerOrder {
  return {
    number: r.number,
    // A voided order is shown to the customer as cancelled.
    status: r.voided_at ? "cancelled" : r.status,
    fulfilment: r.fulfilment,
    deliveryArea: r.delivery_area?.name ?? null,
    items: r.order_items.map((i) => `${i.quantity} × ${shortName(i.name)}`).join(", "),
    totalKobo: Number(r.total_kobo),
    customerName: r.customer_name,
    deliveryAddress: r.delivery_address,
    lines: r.order_items.map((i) => ({ name: i.name, quantity: i.quantity, lineTotalKobo: Number(i.line_total_kobo) })),
    subtotalKobo: Number(r.subtotal_kobo),
    deliveryFeeKobo: Number(r.delivery_fee_kobo),
    paid: r.payments.length > 0,
    proofSent: r.transfer_proof_at !== null,
  };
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
export async function findOrderForCustomer(rawNumber: string, rawPhone: string): Promise<TrackedOrder | null> {
  const number = normaliseOrderNumber(rawNumber);
  const phone = toWhatsAppNumber(rawPhone);
  if (!number || !phone) return null;

  const { data } = await createAdminClient()
    .from("orders")
    .select(FIELDS)
    .eq("number", number)
    .eq("customer_phone", phone)
    .maybeSingle();
  if (!data) return null;

  const { number: n, status, fulfilment, deliveryArea, items, totalKobo } = toCustomerOrder(data as unknown as Row);
  return { number: n, status, fulfilment, deliveryArea, items, totalKobo };
}

/** The order behind a secret order link, or null. Online orders only. */
export async function getOrderByToken(token: string): Promise<CustomerOrder | null> {
  if (!isId(token)) return null;
  const { data } = await createAdminClient()
    .from("orders")
    .select(FIELDS)
    .eq("access_token", token)
    .eq("channel", "online")
    .maybeSingle();
  return data ? toCustomerOrder(data as unknown as Row) : null;
}
