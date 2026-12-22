"use server";

import { refresh, updateTag } from "next/cache";
import type { FulfilmentMethod } from "@/types";
import { CATALOG_TAG } from "@/lib/data/catalog-tags";
import { cleanLines, isId, type CartLine } from "@/lib/pricing/cart";
import { createAdminClient } from "@/lib/supabase/admin";
import { createPublicClient } from "@/lib/supabase/public";
import { toWhatsAppNumber } from "@/lib/whatsapp";

export interface PlaceOrderInput {
  lines: CartLine[];
  name: string;
  phone: string;
  fulfilment: FulfilmentMethod;
  deliveryAreaId?: string;
  address?: string;
  note?: string;
  /** Made once per checkout in the browser, so a retried request is saved once. */
  clientRef?: string;
}

export type PlaceOrderResult = { ok: true; token: string } | { ok: false; error: string };

/**
 * Place an online order as a guest. The database function place_online_order
 * prices everything itself, checks minimum orders, delivery areas and stock,
 * and sets the stock aside until the order goes out (all or nothing).
 */
export async function placeOnlineOrder(input: PlaceOrderInput): Promise<PlaceOrderResult> {
  const lines = cleanLines(input?.lines);
  if (lines.length === 0) return { ok: false, error: "Your cart is empty." };

  const name = String(input.name ?? "").trim();
  if (name.length < 2) return { ok: false, error: "Enter your name." };
  const phone = toWhatsAppNumber(String(input.phone ?? ""));
  if (!phone) return { ok: false, error: "Enter your phone number, for example 0803 123 4567." };

  const fulfilment: FulfilmentMethod = input.fulfilment === "delivery" ? "delivery" : "pickup";
  if (fulfilment === "delivery" && !isId(input.deliveryAreaId)) {
    return { ok: false, error: "Choose your delivery area." };
  }

  const { data, error } = await createPublicClient().rpc("place_online_order", {
    p_lines: lines,
    p_customer_name: name.slice(0, 100),
    p_customer_phone: phone,
    p_fulfilment: fulfilment,
    p_delivery_area_id: fulfilment === "delivery" ? input.deliveryAreaId : null,
    p_delivery_address: fulfilment === "delivery" ? String(input.address ?? "").slice(0, 300) : "",
    p_note: String(input.note ?? "").slice(0, 500),
    p_client_ref: isId(input.clientRef) ? input.clientRef : null,
  });
  if (error) {
    // Messages raised by the database are written for the customer.
    return {
      ok: false,
      error: error.code === "P0001" ? error.message : "Your order could not be placed. Check your connection and try again.",
    };
  }
  const order = (data as { access_token: string }[] | null)?.[0];
  if (!order) return { ok: false, error: "Your order could not be placed. Try again." };

  // Stock was set aside: refresh the shop's "in stock" labels.
  updateTag(CATALOG_TAG);
  return { ok: true, token: order.access_token };
}

export type ProofState = { status: "idle" } | { status: "error"; message: string } | { status: "done" };

const PROOF_TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
const MAX_PROOF_BYTES = 4 * 1024 * 1024;

/**
 * The customer's payment screenshot. Stored in a private bucket with the
 * server's key; only the owners see it, through short-lived links.
 */
export async function uploadTransferProof(_prev: ProofState, form: FormData): Promise<ProofState> {
  const token = form.get("token");
  const file = form.get("proof");
  if (!isId(token)) return { status: "error", message: "This order link is not valid." };
  if (!(file instanceof File) || file.size === 0) {
    return { status: "error", message: "Choose the screenshot of your transfer." };
  }
  const ext = PROOF_TYPES[file.type];
  if (!ext) return { status: "error", message: "Upload a photo or screenshot (JPG, PNG or WebP)." };
  if (file.size > MAX_PROOF_BYTES) return { status: "error", message: "That picture is too big. Take a screenshot instead." };

  const admin = createAdminClient();
  const { data: order } = await admin
    .from("orders")
    .select("id, status, voided_at, payments(id)")
    .eq("access_token", token)
    .eq("channel", "online")
    .maybeSingle();
  if (!order) return { status: "error", message: "This order link is not valid." };
  if (order.status !== "received" || order.voided_at || order.payments.length > 0) {
    return { status: "error", message: "This order is no longer waiting for payment." };
  }

  const path = `${order.id}/${Date.now()}.${ext}`;
  const { error: uploadError } = await admin.storage
    .from("transfer-proofs")
    .upload(path, file, { contentType: file.type, upsert: false });
  if (uploadError) return { status: "error", message: "The screenshot could not be sent. Try again." };

  const { error } = await admin
    .from("orders")
    .update({ transfer_proof_path: path, transfer_proof_at: new Date().toISOString() })
    .eq("id", order.id);
  if (error) return { status: "error", message: "The screenshot could not be saved. Try again." };

  refresh();
  return { status: "done" };
}
