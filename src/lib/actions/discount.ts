"use server";

import type { AppliedDiscount } from "@/lib/pricing/cart";
import { sampleDiscountCodes } from "@/lib/data/sample/discounts";

/** Today's date in Abuja (YYYY-MM-DD), for comparing with code start and end dates. */
function todayInLagos(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Lagos" }).format(new Date());
}

/**
 * Check a discount code on the server, so the list of codes is never sent to
 * the browser. Checkout will check it again when the order is placed.
 */
export async function checkDiscountCode(
  rawCode: string,
): Promise<{ ok: true; discount: AppliedDiscount } | { ok: false; error: string }> {
  const code = String(rawCode ?? "").trim().toUpperCase().slice(0, 40);
  if (!code) return { ok: false, error: "Enter a discount code." };

  const found = sampleDiscountCodes.find((d) => d.code.toUpperCase() === code);
  const today = todayInLagos();
  if (
    !found ||
    !found.active ||
    found.startsAt > today ||
    (found.endsAt !== null && found.endsAt < today)
  ) {
    return { ok: false, error: "That code is not valid." };
  }

  return {
    ok: true,
    discount:
      found.type === "percent"
        ? { code: found.code, type: "percent", percent: found.percent }
        : { code: found.code, type: "fixed", amountKobo: found.amountKobo },
  };
}
