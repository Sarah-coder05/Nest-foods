"use server";

import { refresh, updateTag } from "next/cache";
import { requireSuperAdmin } from "@/lib/auth";
import { SETTINGS_TAG } from "@/lib/data/catalog-tags";
import { isId } from "@/lib/pricing/cart";
import { createClient } from "@/lib/supabase/server";

/*
 * Shop settings, owners only. Writes go through the owner's own session, so
 * Row Level Security enforces the same rule in the database.
 */

export type SettingsState = { status: "idle" } | { status: "error"; message: string } | { status: "saved" };

/** Naira typed by a person ("1,500" or "1500") → kobo, or null if it isn't a sensible amount. */
function nairaToKobo(raw: FormDataEntryValue | null): number | null {
  const text = String(raw ?? "").replace(/[₦,\s]/g, "");
  if (!/^\d{1,7}$/.test(text)) return null;
  return Number(text) * 100;
}

/** The account customers pay into. Online checkout opens once the number is set. */
export async function saveBankDetails(_prev: SettingsState, form: FormData): Promise<SettingsState> {
  await requireSuperAdmin();
  const bankName = String(form.get("bankName") ?? "").trim().slice(0, 60);
  const accountName = String(form.get("accountName") ?? "").trim().replace(/\s+/g, " ").slice(0, 100);
  const accountNumber = String(form.get("accountNumber") ?? "").replace(/\s/g, "");

  const clearing = !bankName && !accountName && !accountNumber;
  if (!clearing) {
    if (bankName.length < 2) return { status: "error", message: "Enter the bank's name." };
    if (accountName.length < 2) return { status: "error", message: "Enter the account name." };
    if (!/^\d{10}$/.test(accountNumber)) return { status: "error", message: "The account number should be 10 digits." };
  }

  const supabase = await createClient();
  const { error, count } = await supabase
    .from("site_settings")
    .update({ bank_name: bankName, bank_account_name: accountName, bank_account_number: accountNumber }, { count: "exact" })
    .eq("id", true);
  if (error || count === 0) return { status: "error", message: "The details did not save. Try again." };

  updateTag(SETTINGS_TAG);
  return { status: "saved" };
}

/** Add a delivery area, or change one (name, fee, on or off). */
export async function saveDeliveryArea(_prev: SettingsState, form: FormData): Promise<SettingsState> {
  await requireSuperAdmin();
  const id = form.get("id");
  const name = String(form.get("name") ?? "").trim().replace(/\s+/g, " ").slice(0, 60);
  const fee = nairaToKobo(form.get("fee"));
  const active = form.get("active") !== "off";

  if (name.length < 2) return { status: "error", message: "Enter the area's name." };
  if (fee === null) return { status: "error", message: "Enter the delivery fee in Naira, for example 1500 (0 for free)." };

  const supabase = await createClient();
  const row = { name, fee_kobo: fee, active };
  const { error } = isId(id)
    ? await supabase.from("delivery_areas").update(row).eq("id", id)
    : await supabase.from("delivery_areas").insert(row);
  if (error) {
    return {
      status: "error",
      message: error.code === "23505" ? "There is already an area with that name." : "The area did not save. Try again.",
    };
  }

  updateTag(SETTINGS_TAG);
  refresh();
  return { status: "saved" };
}
