import type { Kobo } from "@/types";

const naira = new Intl.NumberFormat("en-NG", { maximumFractionDigits: 0 });
const nairaWithKobo = new Intl.NumberFormat("en-NG", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** Format kobo as Naira, for example 1250000 → "₦12,500". Shows kobo only when not whole Naira. */
export function formatNaira(amount: Kobo): string {
  const whole = amount % 100 === 0;
  return `₦${(whole ? naira : nairaWithKobo).format(amount / 100)}`;
}
