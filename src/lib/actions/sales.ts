"use server";

import { updateTag } from "next/cache";
import type { PaymentMethod } from "@/types";
import { requireStaff } from "@/lib/auth";
import { CATALOG_TAG } from "@/lib/data/catalog-tags";
import { isValidQuantity, type CartLine } from "@/lib/pricing/cart";
import { createClient } from "@/lib/supabase/server";
import { toWhatsAppNumber } from "@/lib/whatsapp";

const SHOP_PAYMENTS: PaymentMethod[] = ["cash", "pos_card", "bank_transfer"];
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export interface RecordSaleInput {
  lines: CartLine[];
  paymentMethod: PaymentMethod;
  customerName?: string;
  customerPhone?: string;
  /** Made by the phone once per sale, so a retried request is not saved twice. */
  clientRef?: string;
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
 * Record a sale made at the shop counter. The phone sends only what was sold
 * and how it was paid; the database function record_shop_sale works out the
 * prices, checks wholesale minimums and stock, and saves the order, payment
 * and stock movements together (all or nothing).
 */
export async function recordShopSale(input: RecordSaleInput): Promise<RecordSaleResult> {
  // Signed-in staff only. Sends anyone else to sign in.
  const staff = await requireStaff();

  if (!SHOP_PAYMENTS.includes(input?.paymentMethod)) {
    return { ok: false, error: "Choose how the customer paid." };
  }
  const lines = Array.isArray(input?.lines)
    ? input.lines.filter(
        (l) =>
          (l?.kind === "product" || l?.kind === "package") &&
          typeof l.id === "string" &&
          UUID.test(l.id) &&
          isValidQuantity(l.quantity),
      )
    : [];
  if (lines.length === 0) return { ok: false, error: "Add at least one item." };

  const phoneInput = String(input.customerPhone ?? "").trim();
  const phone = phoneInput ? toWhatsAppNumber(phoneInput) : "";
  if (phoneInput && !phone) {
    return { ok: false, error: "Check the customer's phone number, for example 0803 123 4567." };
  }
  const clientRef = input.clientRef && UUID.test(input.clientRef) ? input.clientRef : null;

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("record_shop_sale", {
    p_lines: lines.map((l) => ({ kind: l.kind, id: l.id, quantity: l.quantity })),
    p_payment_method: input.paymentMethod,
    p_customer_name: String(input.customerName ?? "").trim().slice(0, 100),
    p_customer_phone: phone,
    p_client_ref: clientRef,
  });
  if (error) {
    // Messages raised by the database are written for the sales person.
    const friendly = error.code === "P0001" || error.code === "42501";
    return { ok: false, error: friendly ? error.message : "The sale could not be saved. Check your connection and try again." };
  }

  const sale = (data as { order_id: string; order_number: string; total_kobo: number }[])[0];
  if (!sale) return { ok: false, error: "The sale could not be saved. Try again." };

  // Stock changed: refresh the shop's "in stock" labels and the sale screen.
  updateTag(CATALOG_TAG);

  // The receipt shows exactly what was saved.
  const { data: items } = await supabase
    .from("order_items")
    .select("name, quantity, line_total_kobo")
    .eq("order_id", sale.order_id);

  return {
    ok: true,
    orderNumber: sale.order_number,
    staffName: staff.name,
    lines: (items ?? []).map((i) => ({
      name: i.name,
      quantity: i.quantity,
      lineTotalKobo: Number(i.line_total_kobo),
    })),
    totalKobo: Number(sale.total_kobo),
    paymentMethod: input.paymentMethod,
  };
}
