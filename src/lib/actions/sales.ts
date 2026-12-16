"use server";

import type { PaymentMethod } from "@/types";
import { requireStaff } from "@/lib/auth";
import { getCatalog, getStockLevels } from "@/lib/data/admin";
import { isValidQuantity, priceCart, type CartLine } from "@/lib/pricing/cart";

const SHOP_PAYMENTS: PaymentMethod[] = ["cash", "pos_card", "bank_transfer"];

export interface RecordSaleInput {
  lines: CartLine[];
  paymentMethod: PaymentMethod;
  customerName?: string;
  customerPhone?: string;
}

export type RecordSaleResult =
  | {
      ok: true;
      orderNumber: string;
      staffName: string;
      lines: { name: string; quantity: number; lineTotalKobo: number }[];
      totalKobo: number;
      paymentMethod: PaymentMethod;
    }
  | { ok: false; error: string };

/**
 * Record a sale made at the shop counter. Everything the phone sends is
 * checked again here: items, quantities, stock and prices are worked out on
 * the server, never trusted from the browser.
 *
 * NOT SAVED YET: there is no database. With Supabase this will insert the
 * order and its stock movements in one transaction.
 */
export async function recordShopSale(input: RecordSaleInput): Promise<RecordSaleResult> {
  // Signed-in staff only. Sends anyone else to sign in.
  const staff = await requireStaff();

  if (!SHOP_PAYMENTS.includes(input?.paymentMethod)) {
    return { ok: false, error: "Choose how the customer paid." };
  }
  const lines = Array.isArray(input?.lines)
    ? input.lines.filter(
        (l) => (l?.kind === "product" || l?.kind === "package") && typeof l.id === "string" && isValidQuantity(l.quantity),
      )
    : [];
  if (lines.length === 0) return { ok: false, error: "Add at least one item." };

  const [catalog, stock] = await Promise.all([getCatalog(), getStockLevels()]);

  // Units of each product this sale takes out of stock (dozens count as 12).
  const used = new Map<string, number>();
  for (const line of lines) {
    if (line.kind === "product") {
      used.set(line.id, (used.get(line.id) ?? 0) + line.quantity);
    } else {
      const pkg = catalog.packages.find((p) => p.id === line.id);
      if (pkg) used.set(pkg.productId, (used.get(pkg.productId) ?? 0) + line.quantity * pkg.unitsPerPackage);
    }
  }
  for (const [productId, units] of used) {
    const level = stock.find((s) => s.id === productId);
    if (!level || units > level.stockQuantity) {
      return {
        ok: false,
        error: `Not enough ${level ? level.name : "stock"} in stock (${level?.stockQuantity ?? 0} left).`,
      };
    }
  }

  const priced = priceCart(lines, catalog);
  if (!priced.canCheckout) {
    return { ok: false, error: priced.lines.find((l) => l.problem)?.problem ?? "Check the items." };
  }

  return {
    ok: true,
    orderNumber: `NF-${String(Date.now()).slice(-5)}`,
    staffName: staff.name,
    lines: priced.lines.map((l) => ({ name: l.name, quantity: l.quantity, lineTotalKobo: l.lineTotalKobo })),
    totalKobo: priced.totalKobo,
    paymentMethod: input.paymentMethod,
  };
}
