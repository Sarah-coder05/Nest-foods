import type { StockLevel } from "@/lib/data/admin";

const plural = { bottle: "bottles", keg: "kegs", jerrycan: "jerrycans", refill: "refills" } as const;

/** For example "2L bottles" or "5L kegs". */
export function stockName(s: StockLevel): string {
  return s.container === "jerrycan"
    ? "Bulk oil (25L jerrycans)"
    : `${s.sizeLitres}L ${plural[s.container]}`;
}

/** Bar length: full at four times the minimum stock level. */
export function stockFraction(s: StockLevel): number {
  const full = Math.max(1, s.minStockLevel * 4);
  return Math.min(1, s.stockQuantity / full);
}
