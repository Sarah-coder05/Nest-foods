"use server";

import type { AppliedDiscount } from "@/lib/pricing/cart";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Check a discount code on the server, so the list of codes is never sent to
 * the browser (only owners can read the table). Not offered in the cart yet:
 * the owners have no codes, and checkout does not take them.
 */
export async function checkDiscountCode(
  rawCode: string,
): Promise<{ ok: true; discount: AppliedDiscount } | { ok: false; error: string }> {
  const code = String(rawCode ?? "").trim().toUpperCase().slice(0, 40);
  if (!/^[A-Z0-9-]{3,30}$/.test(code)) return { ok: false, error: "Enter a discount code." };

  const now = new Date().toISOString();
  const { data: found } = await createAdminClient()
    .from("discount_codes")
    .select("code, type, percent, amount_kobo, starts_at, ends_at")
    .eq("code", code)
    .eq("active", true)
    .lte("starts_at", now)
    .maybeSingle();
  if (!found || (found.ends_at && found.ends_at < now)) {
    return { ok: false, error: "That code is not valid." };
  }

  return {
    ok: true,
    discount:
      found.type === "percent"
        ? { code: found.code, type: "percent", percent: found.percent }
        : { code: found.code, type: "fixed", amountKobo: Number(found.amount_kobo) },
  };
}
