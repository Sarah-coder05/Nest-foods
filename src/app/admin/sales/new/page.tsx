import type { Metadata } from "next";
import { SaleRecorder } from "@/components/admin/SaleRecorder";
import { getCatalog, getCurrentStaff, getStockLevels } from "@/lib/data/admin";

export const metadata: Metadata = { title: "Record a sale" };

/** Phone screen for sales staff. Shows stock, never cost prices or profit. */
export default async function RecordSalePage() {
  const [catalog, stock, staff] = await Promise.all([
    getCatalog(),
    getStockLevels(),
    getCurrentStaff(),
  ]);

  return (
    <SaleRecorder
      catalog={catalog}
      stock={Object.fromEntries(stock.map((s) => [s.id, s.stockQuantity]))}
      staffName={staff.name}
    />
  );
}
