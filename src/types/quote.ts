/** A gift / souvenir pack request. The owners reply with a price. */
export interface QuoteRequest {
  id: string;
  number: string;
  customerName: string;
  customerPhone: string;
  /** For example "50 × 1L, custom label". */
  summary: string;
  occasion: string;
  /** Date the customer needs the packs, ISO date. */
  neededBy: string;
  status: "new" | "priced" | "accepted" | "declined";
}
