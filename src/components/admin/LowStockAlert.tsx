import Link from "next/link";
import type { StockLevel } from "@/lib/data/admin";
import { WarningIcon } from "@/components/ui/icons";
import { stockName } from "./stock";

export function LowStockAlert({ stock }: { stock: StockLevel[] }) {
  const low = stock.filter((s) => s.status !== "ok");
  if (low.length === 0) return null;

  const list = low
    .map((s) => {
      const name = s.container === "jerrycan" ? "25L jerrycans" : stockName(s);
      return `${name} (${s.status === "out" ? "out" : `${s.stockQuantity} left`})`;
    })
    .join(", ");

  return (
    <div
      role="alert"
      className="flex flex-col gap-2 rounded-[14px] border border-[#f3c3b5] bg-warn-bg px-4 py-3.5 text-palm-hover sm:flex-row sm:items-center sm:gap-4 md:px-5"
    >
      <div className="flex flex-1 gap-3">
        <WarningIcon size={20} className="mt-0.5 flex-none" />
        <p className="leading-[1.45]">
          <b>
            {low.length} {low.length === 1 ? "item" : "items"} below minimum stock:
          </b>{" "}
          {list}.
        </p>
      </div>
      <Link
        href="/admin/inventory"
        className="ml-8 self-start py-2 font-semibold whitespace-nowrap text-palm underline hover:text-palm-hover sm:ml-0 sm:self-auto"
      >
        Plan repackaging
      </Link>
    </div>
  );
}
