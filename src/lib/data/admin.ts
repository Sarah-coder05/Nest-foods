import "server-only";
import type { ContainerType, CustomerType, Kobo, OrderChannel, PaymentMethod, QuoteRequest } from "@/types";
import type { Catalog } from "@/lib/pricing/cart";
import { channelLabel, paymentLabel } from "@/lib/orders";
import { createClient } from "@/lib/supabase/server";
import { getProducts } from "./products";
import { getPackages } from "./packages";

/*
 * Admin and staff data, read with the signed-in person's own session, so
 * Row Level Security decides what comes back: a sales person only ever gets
 * their own sales. Pages must also call requireStaff() / requireSuperAdmin().
 */

/** Products and packages with public prices, used to price sales. */
export async function getCatalog(): Promise<Catalog> {
  const [products, packages] = await Promise.all([getProducts(), getPackages()]);
  return { products, packages };
}

export interface StockLevel {
  id: string;
  name: string;
  sizeLitres: number;
  container: ContainerType;
  stockQuantity: number;
  minStockLevel: number;
  status: "ok" | "low" | "out";
}

/** Stock for each item. Sales staff may see this; it has no cost prices. */
export async function getStockLevels(): Promise<StockLevel[]> {
  const supabase = await createClient();
  const [{ data: products, error }, { data: stock, error: stockError }] = await Promise.all([
    supabase
      .from("products")
      .select("id, name, size_litres, container, min_stock_level, sort_order")
      .eq("active", true)
      .order("sort_order"),
    supabase.rpc("product_stock"),
  ]);
  if (error) throw new Error(`Could not load products: ${error.message}`);
  if (stockError) throw new Error(`Could not load stock: ${stockError.message}`);

  const available = new Map(
    ((stock ?? []) as { product_id: string; available: number }[]).map((s) => [s.product_id, s.available]),
  );

  return (products ?? [])
    // Refills into a customer's own keg come out of the sealed 25L stock.
    .filter((p) => p.container !== "refill")
    // Sealed 25L kegs (bulk) first, then the repackaged sizes in display order.
    .sort((a, b) => {
      const bulk = (p: typeof a) => (p.container === "jerrycan" ? 0 : 1);
      return bulk(a) - bulk(b) || a.sort_order - b.sort_order;
    })
    .map((p) => {
      const qty = available.get(p.id) ?? 0;
      return {
        id: p.id,
        name: p.name,
        sizeLitres: Number(p.size_litres),
        container: p.container as ContainerType,
        stockQuantity: qty,
        minStockLevel: p.min_stock_level,
        status: qty <= 0 ? "out" : qty < p.min_stock_level ? "low" : "ok",
      };
    });
}

/** Stock available to sell, by product id, including refills (which sell from the 25L stock). */
export async function getSellableStock(): Promise<Record<string, number>> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("product_stock");
  if (error) throw new Error(`Could not load stock: ${error.message}`);
  return Object.fromEntries(
    ((data ?? []) as { product_id: string; available: number }[]).map((s) => [s.product_id, s.available]),
  );
}

export interface OrderRow {
  number: string;
  channel: OrderChannel;
  channelLabel: string;
  customerName: string;
  customerType: CustomerType;
  items: string;
  fulfilment: string;
  payment: string;
  paymentNote: string;
  staffName: string | null;
  time: string;
  totalKobo: Kobo;
}

const ORDER_FIELDS =
  "number, channel, customer_name, fulfilment, total_kobo, created_at, " +
  "staff:staff_id(name), customer:customer_id(type), delivery_area:delivery_area_id(name), " +
  "order_items(name, quantity), payments(method), transfer_proof_at";

interface OrderRecord {
  number: string;
  channel: OrderChannel;
  customer_name: string;
  fulfilment: "delivery" | "pickup";
  total_kobo: number;
  created_at: string;
  staff: { name: string } | null;
  customer: { type: CustomerType } | null;
  delivery_area: { name: string } | null;
  order_items: { name: string; quantity: number }[];
  payments: { method: PaymentMethod }[];
  transfer_proof_at: string | null;
}

/** "Pure palm oil, 2L" → "2L"; "1L dozen" stays as it is. */
function shortName(name: string): string {
  return name.replace(/^Pure palm oil,\s*/i, "");
}

function lagosTime(iso: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Africa/Lagos",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(new Date(iso));
}

function toRow(o: OrderRecord): OrderRow {
  const methods = [...new Set(o.payments.map((p) => p.method))];
  return {
    number: o.number,
    channel: o.channel,
    channelLabel: channelLabel[o.channel],
    customerName: o.customer_name || "Walk-in customer",
    customerType: o.customer?.type ?? "retail",
    items: o.order_items.map((i) => `${i.quantity} × ${shortName(i.name)}`).join(", "),
    fulfilment: o.fulfilment === "pickup" ? "Pickup" : `Delivery, ${o.delivery_area?.name ?? ""}`.trim(),
    payment: methods.length ? methods.map((m) => paymentLabel[m]).join(" + ") : "Not paid",
    paymentNote: methods.length ? "" : o.transfer_proof_at ? "Screenshot sent, check payment" : "Waiting for payment",
    staffName: o.staff?.name ?? null,
    time: lagosTime(o.created_at),
    totalKobo: Number(o.total_kobo),
  };
}

/** Abuja is on West Africa Time, UTC+1 all year (no daylight saving). */
const LAGOS_OFFSET_MS = 60 * 60 * 1000;

/** Start of today, this week (Monday) and this month on Abuja time, plus the month's first date. */
function periodStarts() {
  const lagos = new Date(Date.now() + LAGOS_OFFSET_MS); // read with getUTC* = Abuja wall clock
  const y = lagos.getUTCFullYear();
  const m = lagos.getUTCMonth();
  const d = lagos.getUTCDate();
  const day = new Date(Date.UTC(y, m, d) - LAGOS_OFFSET_MS);
  const weekday = (lagos.getUTCDay() + 6) % 7; // Monday = 0
  const week = new Date(day.getTime() - weekday * 86_400_000);
  const month = new Date(Date.UTC(y, m, 1) - LAGOS_OFFSET_MS);
  const monthFirstDate = `${y}-${String(m + 1).padStart(2, "0")}-01`;
  return { day, week, month, monthFirstDate };
}

/** Today's sales on every channel, newest first (a sales person gets only their own). */
export async function getTodaysSales(): Promise<OrderRow[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("orders")
    .select(ORDER_FIELDS)
    .gte("created_at", periodStarts().day.toISOString())
    .is("voided_at", null)
    .neq("status", "cancelled")
    .not("released_at", "is", null)
    .order("created_at", { ascending: false })
    .limit(200);
  if (error) throw new Error(`Could not load today's sales: ${error.message}`);
  return ((data ?? []) as unknown as OrderRecord[]).map(toRow);
}

/** Online orders waiting for staff to confirm them. */
export async function getOrdersToConfirm(): Promise<OrderRow[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("orders")
    .select(ORDER_FIELDS)
    .eq("channel", "online")
    .eq("status", "received")
    .is("voided_at", null)
    .order("created_at", { ascending: false })
    .limit(50);
  if (error) throw new Error(`Could not load orders: ${error.message}`);
  return ((data ?? []) as unknown as OrderRecord[]).map(toRow);
}

/** New gift-pack requests. Super admins only (RLS returns nothing to others). */
export async function getNewQuoteRequests(): Promise<QuoteRequest[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("quote_requests")
    .select("id, number, customer_name, customer_phone, summary, occasion, needed_by, status")
    .eq("status", "new")
    .order("created_at", { ascending: false })
    .limit(20);
  if (error) throw new Error(`Could not load quote requests: ${error.message}`);
  return (data ?? []).map((q) => ({
    id: q.id,
    number: q.number,
    customerName: q.customer_name,
    customerPhone: q.customer_phone,
    summary: q.summary,
    occasion: q.occasion,
    neededBy: q.needed_by ?? "",
    status: q.status,
  }));
}

export interface SalesSummary {
  today: { totalKobo: Kobo; orders: number };
  week: { totalKobo: Kobo; orders: number };
  /** profitKobo is null until cost prices are entered for everything sold. */
  month: { totalKobo: Kobo; orders: number; profitKobo: Kobo | null };
}

/** OWNER ONLY: includes profit. Never call this for a sales-staff session. */
export async function getSalesSummary(): Promise<SalesSummary> {
  const supabase = await createClient();
  const { day, week, month, monthFirstDate } = periodStarts();
  const from = week < month ? week : month;

  const [{ data: orders, error }, { data: expenses, error: expenseError }] = await Promise.all([
    supabase
      .from("orders")
      .select("created_at, total_kobo, delivery_fee_kobo, order_items(quantity, order_item_costs(unit_cost_kobo))")
      .gte("created_at", from.toISOString())
      .is("voided_at", null)
      .neq("status", "cancelled")
      .not("released_at", "is", null)
      .limit(10000),
    supabase
      .from("expenses")
      .select("amount_kobo")
      .gte("spent_on", monthFirstDate)
      .is("voided_at", null)
      .limit(10000),
  ]);
  if (error) throw new Error(`Could not load sales: ${error.message}`);
  if (expenseError) throw new Error(`Could not load expenses: ${expenseError.message}`);

  type Row = {
    created_at: string;
    total_kobo: number;
    delivery_fee_kobo: number;
    order_items: { quantity: number; order_item_costs: { unit_cost_kobo: number } | null }[];
  };
  const rows = (orders ?? []) as unknown as Row[];
  const sum = (since: Date) => {
    const inRange = rows.filter((o) => new Date(o.created_at) >= since);
    return { totalKobo: inRange.reduce((s, o) => s + Number(o.total_kobo), 0), orders: inRange.length };
  };

  const monthRows = rows.filter((o) => new Date(o.created_at) >= month);
  let costKnown = true;
  let cogs = 0;
  for (const o of monthRows) {
    for (const item of o.order_items) {
      if (!item.order_item_costs) costKnown = false;
      else cogs += item.quantity * Number(item.order_item_costs.unit_cost_kobo);
    }
  }
  const monthSales = monthRows.reduce((s, o) => s + Number(o.total_kobo) - Number(o.delivery_fee_kobo), 0);
  const monthExpenses = (expenses ?? []).reduce((s, e) => s + Number(e.amount_kobo), 0);

  return {
    today: sum(day),
    week: sum(week),
    month: {
      ...sum(month),
      profitKobo: costKnown ? monthSales - cogs - monthExpenses : null,
    },
  };
}
