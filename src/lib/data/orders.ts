import "server-only";
import type { FulfilmentMethod, Kobo, OrderStatus } from "@/types";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

/*
 * Online orders for the Orders screens, read with the signed-in person's own
 * session: Row Level Security gives owners every order and a sales person only
 * the orders passed to them. Pages must also call requireStaff().
 */

export interface OrderListItem {
  id: string;
  number: string;
  status: OrderStatus;
  fulfilment: FulfilmentMethod;
  customerName: string;
  items: string;
  totalKobo: Kobo;
  createdAt: string;
  paid: boolean;
  proofSent: boolean;
  handledBy: string | null;
  deliveryArea: string | null;
}

const LIST_FIELDS =
  "id, number, status, fulfilment, customer_name, total_kobo, created_at, transfer_proof_at, " +
  "staff:staff_id(name), delivery_area:delivery_area_id(name), order_items(name, quantity), payments(id)";

interface ListRow {
  id: string;
  number: string;
  status: OrderStatus;
  fulfilment: FulfilmentMethod;
  customer_name: string;
  total_kobo: number;
  created_at: string;
  transfer_proof_at: string | null;
  staff: { name: string } | null;
  delivery_area: { name: string } | null;
  order_items: { name: string; quantity: number }[];
  payments: { id: string }[];
}

/** "Pure palm oil, 2L" → "2L". */
export function shortName(name: string): string {
  return name.replace(/^Pure palm oil,\s*/i, "");
}

function toListItem(o: ListRow): OrderListItem {
  return {
    id: o.id,
    number: o.number,
    status: o.status,
    fulfilment: o.fulfilment,
    customerName: o.customer_name,
    items: o.order_items.map((i) => `${i.quantity} × ${shortName(i.name)}`).join(", "),
    totalKobo: Number(o.total_kobo),
    createdAt: o.created_at,
    paid: o.payments.length > 0,
    proofSent: o.transfer_proof_at !== null,
    handledBy: o.staff?.name ?? null,
    deliveryArea: o.delivery_area?.name ?? null,
  };
}

/** Open online orders (oldest first, so nobody waits) and the 20 most recently closed. */
export async function getOnlineOrders(): Promise<{ open: OrderListItem[]; closed: OrderListItem[] }> {
  const supabase = await createClient();
  const [open, closed] = await Promise.all([
    supabase
      .from("orders")
      .select(LIST_FIELDS)
      .eq("channel", "online")
      .is("voided_at", null)
      .not("status", "in", "(completed,cancelled)")
      .order("created_at")
      .limit(200),
    supabase
      .from("orders")
      .select(LIST_FIELDS)
      .eq("channel", "online")
      .in("status", ["completed", "cancelled"])
      .order("created_at", { ascending: false })
      .limit(20),
  ]);
  if (open.error) throw new Error(`Could not load orders: ${open.error.message}`);
  if (closed.error) throw new Error(`Could not load orders: ${closed.error.message}`);
  return {
    open: (open.data as unknown as ListRow[]).map(toListItem),
    closed: (closed.data as unknown as ListRow[]).map(toListItem),
  };
}

export interface OrderDetail extends OrderListItem {
  customerPhone: string;
  deliveryAddress: string | null;
  note: string | null;
  subtotalKobo: Kobo;
  deliveryFeeKobo: Kobo;
  released: boolean;
  handledById: string | null;
  lines: { name: string; quantity: number; unitPriceKobo: Kobo; lineTotalKobo: Kobo }[];
  history: { status: OrderStatus; at: string; by: string | null; note: string | null }[];
  /** Short-lived link to the payment screenshot. Owners only; null for everyone else. */
  proofUrl: string | null;
}

interface DetailRow extends ListRow {
  customer_phone: string;
  delivery_address: string | null;
  note: string | null;
  subtotal_kobo: number;
  delivery_fee_kobo: number;
  released_at: string | null;
  staff_id: string | null;
  transfer_proof_path: string | null;
  voided_at: string | null;
  order_items: { name: string; quantity: number; unit_price_kobo: number; line_total_kobo: number }[];
  order_status_history: { status: OrderStatus; changed_at: string; note: string | null; staff: { name: string } | null }[];
}

/** One online order by its number, or null if it doesn't exist or this person may not see it. */
export async function getOrderDetail(number: string, { isOwner }: { isOwner: boolean }): Promise<OrderDetail | null> {
  if (!/^NF-\d{1,10}$/.test(number)) return null;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("orders")
    .select(
      "id, number, status, fulfilment, customer_name, customer_phone, total_kobo, subtotal_kobo, delivery_fee_kobo, created_at, " +
        "transfer_proof_at, transfer_proof_path, delivery_address, note, released_at, staff_id, voided_at, " +
        "staff:staff_id(name), delivery_area:delivery_area_id(name), payments(id), " +
        "order_items(name, quantity, unit_price_kobo, line_total_kobo), " +
        "order_status_history(status, changed_at, note, staff:changed_by(name))",
    )
    .eq("number", number)
    .eq("channel", "online")
    .maybeSingle();
  if (error) throw new Error(`Could not load the order: ${error.message}`);
  if (!data) return null;
  const o = data as unknown as DetailRow;

  // The screenshot bucket is private: make a 10-minute link, for owners only.
  let proofUrl: string | null = null;
  if (isOwner && o.transfer_proof_path) {
    const { data: signed } = await createAdminClient()
      .storage.from("transfer-proofs")
      .createSignedUrl(o.transfer_proof_path, 600);
    proofUrl = signed?.signedUrl ?? null;
  }

  return {
    ...toListItem({ ...o, order_items: o.order_items }),
    status: o.voided_at ? "cancelled" : o.status,
    customerPhone: o.customer_phone,
    deliveryAddress: o.delivery_address,
    note: o.note,
    subtotalKobo: Number(o.subtotal_kobo),
    deliveryFeeKobo: Number(o.delivery_fee_kobo),
    released: o.released_at !== null,
    handledById: o.staff_id,
    lines: o.order_items.map((i) => ({
      name: i.name,
      quantity: i.quantity,
      unitPriceKobo: Number(i.unit_price_kobo),
      lineTotalKobo: Number(i.line_total_kobo),
    })),
    history: [...o.order_status_history]
      .sort((a, b) => a.changed_at.localeCompare(b.changed_at))
      .map((h) => ({ status: h.status, at: h.changed_at, by: h.staff?.name ?? null, note: h.note })),
    proofUrl,
  };
}

/** Sales staff an owner can pass an order to (active logins). Owners only. */
export async function getSalesStaff(): Promise<{ id: string; name: string }[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("staff")
    .select("id, name")
    .eq("active", true)
    .eq("role", "admin")
    .order("name");
  if (error) throw new Error(`Could not load staff: ${error.message}`);
  return data ?? [];
}
