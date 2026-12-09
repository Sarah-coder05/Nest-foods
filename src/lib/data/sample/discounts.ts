import type { DiscountCode } from "@/types";

/** SAMPLE DATA ONLY. Replaced by the Supabase `discount_codes` table later. */
export const sampleDiscountCodes: DiscountCode[] = [
  {
    id: "disc_festive",
    code: "FESTIVE",
    type: "percent",
    percent: 10,
    startsAt: "2026-12-01",
    endsAt: "2027-01-15",
    active: true,
  },
  {
    id: "disc_welcome",
    code: "WELCOME2K",
    type: "fixed",
    amountKobo: 2_000_00,
    startsAt: "2026-01-01",
    endsAt: null,
    active: true,
  },
];
