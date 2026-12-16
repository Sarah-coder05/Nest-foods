import "server-only";
import type {
  ContainerType,
  CustomerType,
  Kobo,
  OrderChannel,
  QuoteRequest,
  StaffUser,
} from "@/types";
import { priceCart, type Catalog } from "@/lib/pricing/cart";
import { channelLabel, itemSummary, paymentLabel } from "@/lib/orders";
import { getProducts } from "./products";
import { getPackages } from "./packages";
import { sampleProducts } from "./sample/products";
import {
  sampleCurrentStaffId,
  sampleOrders,
  sampleQuoteRequests,
  sampleSalesSummary,
  sampleStaff,
} from "./sample/admin";

/*
 * Admin and staff data. Until logins exist (Supabase Auth) these are only
 * protected by not being linked from the storefront. Role checks and Row
 * Level Security come with Supabase.
 */

export interface StockLevel {
  id: string;
  name: string;
  sizeLitres: number;
  container: ContainerType;
  stockQuantity: number;
  minStockLevel: number;
  status: "ok" | "low" | "out";
}

/** Stock for each size. Sales staff may see this; it has no cost prices. */
export async function getStockLevels(): Promise<StockLevel[]> {
  return sampleProducts
    // Refills into a customer's own keg come out of bulk stock, so they have no stock of their own.
    .filter((p) => p.active && p.container !== "refill")
    // Bulk oil (25L jerrycans) first, then the repackaged sizes in display order.
    .sort((a, b) => {
      const bulk = (p: typeof a) => (p.container === "jerrycan" ? 0 : 1);
      return bulk(a) - bulk(b) || a.sortOrder - b.sortOrder;
    })
    .map((p) => ({
      id: p.id,
      name: p.name,
      sizeLitres: p.sizeLitres,
      container: p.container,
      stockQuantity: p.stockQuantity,
      minStockLevel: p.minStockLevel,
      status:
        p.stockQuantity <= 0 ? "out" : p.stockQuantity < p.minStockLevel ? "low" : "ok",
    }));
}

export async function getCurrentStaff(): Promise<StaffUser> {
  return sampleStaff.find((s) => s.id === sampleCurrentStaffId) ?? sampleStaff[0];
}

/** Products and packages with public prices, used to price sales. */
export async function getCatalog(): Promise<Catalog> {
  const [products, packages] = await Promise.all([getProducts(), getPackages()]);
  return { products, packages };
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

async function orderRows(filter: (o: (typeof sampleOrders)[number]) => boolean): Promise<OrderRow[]> {
  const catalog = await getCatalog();
  return sampleOrders.filter(filter).map((o) => ({
    number: o.number,
    channel: o.channel,
    channelLabel: channelLabel[o.channel],
    customerName: o.customerName,
    customerType: o.customerType,
    items: itemSummary(o.lines, catalog),
    fulfilment: o.fulfilment === "pickup" ? "Pickup" : `Delivery, ${o.deliveryArea ?? ""}`.trim(),
    payment: paymentLabel[o.paymentMethod],
    paymentNote: o.paymentNote,
    staffName: sampleStaff.find((s) => s.id === o.staffId)?.name ?? null,
    time: o.time,
    totalKobo: priceCart(o.lines, catalog).subtotalKobo,
  }));
}

/** Today's completed sales on every channel, newest first. */
export async function getTodaysSales(): Promise<OrderRow[]> {
  const rows = await orderRows((o) => o.status !== "received" && o.status !== "cancelled");
  return rows.sort((a, b) => b.time.localeCompare(a.time));
}

/** Online orders waiting for staff to confirm them. */
export async function getOrdersToConfirm(): Promise<OrderRow[]> {
  const rows = await orderRows((o) => o.channel === "online" && o.status === "received");
  return rows.sort((a, b) => b.time.localeCompare(a.time));
}

export async function getNewQuoteRequests(): Promise<QuoteRequest[]> {
  return sampleQuoteRequests.filter((q) => q.status === "new");
}

export interface SalesSummary {
  today: { totalKobo: Kobo; orders: number };
  week: { totalKobo: Kobo; orders: number };
  month: { totalKobo: Kobo; orders: number; profitKobo: Kobo };
}

/** OWNER ONLY: includes profit. Never call this for a sales-staff session. */
export async function getSalesSummary(): Promise<SalesSummary> {
  const today = await getTodaysSales();
  return {
    today: {
      totalKobo: today.reduce((sum, o) => sum + o.totalKobo, 0),
      orders: today.length,
    },
    ...sampleSalesSummary,
  };
}
