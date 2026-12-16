"use server";

import { findOrderForCustomer, type TrackedOrder } from "@/lib/data/tracking";

export type TrackResult =
  | { state: "idle" }
  | { state: "found"; order: TrackedOrder }
  | { state: "error"; message: string; number: string; phone: string };

/** Look up an order from the Track order form. */
export async function trackOrder(_prev: TrackResult, form: FormData): Promise<TrackResult> {
  const number = String(form.get("number") ?? "").trim().slice(0, 30);
  const phone = String(form.get("phone") ?? "").trim().slice(0, 30);

  if (!number || !phone) {
    return { state: "error", message: "Enter your order number and phone number.", number, phone };
  }

  const order = await findOrderForCustomer(number, phone);
  if (!order) {
    return {
      state: "error",
      message:
        "We couldn't find an order with that number and phone. Check both and try again, or message us on WhatsApp.",
      number,
      phone,
    };
  }
  return { state: "found", order };
}
