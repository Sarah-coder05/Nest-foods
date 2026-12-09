import type { Kobo } from "./money";

export interface DeliveryArea {
  id: string;
  name: string;
  feeKobo: Kobo;
  active: boolean;
}
