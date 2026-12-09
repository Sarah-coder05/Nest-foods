import type { Kobo } from "./money";

export type DiscountCode =
  | {
      id: string;
      code: string;
      type: "percent";
      /** Whole percent, for example 10 for 10%. */
      percent: number;
      startsAt: string;
      endsAt: string | null;
      active: boolean;
    }
  | {
      id: string;
      code: string;
      type: "fixed";
      amountKobo: Kobo;
      startsAt: string;
      endsAt: string | null;
      active: boolean;
    };
