import type { Metadata } from "next";
import { Suspense } from "react";
import { SaleRecorder } from "@/components/admin/SaleRecorder";
import { requireStaff } from "@/lib/auth";
import { getCatalog, getStockLevels } from "@/lib/data/admin";

export const metadata: Metadata = { title: "Record a sale" };

/** Phone screen for sales staff. Shows stock, never cost prices or profit. */
export default function RecordSalePage() {
  return (
    <Suspense fallback={<p className="p-6 text-muted">Loading</p>}>
      <RecordSale />
    </Suspense>
  );
}

async function RecordSale() {
  const staff = await requireStaff();
  const [catalog, stock] = await Promise.all([getCatalog(), getStockLevels()]);

  return (
    <SaleRecorder
      catalog={catalog}
      stock={Object.fromEntries(stock.map((s) => [s.id, s.stockQuantity]))}
      staffName={staff.name}
    />
  );
}
