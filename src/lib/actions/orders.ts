"use server";

import { refresh, updateTag } from "next/cache";
import type { OrderStatus } from "@/types";
import { requireStaff, requireSuperAdmin } from "@/lib/auth";
import { CATALOG_TAG } from "@/lib/data/catalog-tags";
import { isId } from "@/lib/pricing/cart";
import { createClient } from "@/lib/supabase/server";

/*
 * Handling online orders. Each action calls a database function with the
 * signed-in person's session; the function checks who may do what (owners,
 * or the sales person the order was passed to) and writes the history.
 */

export type OrderActionResult = { ok: true } | { ok: false; error: string };

const STATUSES: OrderStatus[] = [
  "received", "confirmed", "packed", "out_for_delivery", "ready_for_pickup", "completed", "cancelled",
];

function friendly(error: { code?: string; message: string }): OrderActionResult {
  return {
    ok: false,
    error: error.code === "P0001" || error.code === "42501"
      ? error.message
      : "That did not save. Check your connection and try again.",
  };
}

/** Owner saw the money in the bank: record the payment and confirm the order. */
export async function confirmPayment(orderId: string): Promise<OrderActionResult> {
  await requireSuperAdmin();
  if (!isId(orderId)) return { ok: false, error: "Order not found." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("confirm_order_payment", { p_order_id: orderId });
  if (error) return friendly(error);
  refresh();
  return { ok: true };
}

/** Move an order to its next step, or cancel it (owners, with a reason). */
export async function moveOrder(orderId: string, status: OrderStatus, note = ""): Promise<OrderActionResult> {
  await requireStaff();
  if (!isId(orderId) || !STATUSES.includes(status)) return { ok: false, error: "Order not found." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("update_order_status", {
    p_order_id: orderId,
    p_status: status,
    p_note: String(note ?? "").slice(0, 300),
  });
  if (error) return friendly(error);
  // Sending, collecting or cancelling changes stock: refresh the shop's labels.
  updateTag(CATALOG_TAG);
  refresh();
  return { ok: true };
}

/** Pass an order to a sales person, or take it back (staffId null). */
export async function passOrder(orderId: string, staffId: string | null): Promise<OrderActionResult> {
  await requireSuperAdmin();
  if (!isId(orderId) || (staffId !== null && !isId(staffId))) return { ok: false, error: "Order not found." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("assign_order", { p_order_id: orderId, p_staff_id: staffId });
  if (error) return friendly(error);
  refresh();
  return { ok: true };
}
