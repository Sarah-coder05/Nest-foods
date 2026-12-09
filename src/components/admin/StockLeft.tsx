import Link from "next/link";
import type { StockLevel } from "@/lib/data/admin";
import { stockFraction, stockName } from "./stock";

export function StockLeft({ stock }: { stock: StockLevel[] }) {
  return (
    <section className="flex flex-col gap-3.5 rounded-[18px] border border-line bg-white p-4 md:p-5">
      <div className="flex items-baseline justify-between">
        <h2 className="text-lg font-bold">Stock left</h2>
        <Link href="/admin/inventory" className="py-2 text-sm font-semibold text-palm underline">
          Inventory
        </Link>
      </div>
      <ul className="flex flex-col gap-4">
        {stock.map((s) => {
          const alert = s.status !== "ok";
          const label =
            s.status === "out"
              ? `${stockName(s)} · Out of stock`
              : s.status === "low"
                ? `${stockName(s)} · Low`
                : stockName(s);
          const value = alert
            ? `${s.stockQuantity} / min ${s.minStockLevel}`
            : s.container === "jerrycan"
              ? `${s.stockQuantity} · ${s.stockQuantity * s.sizeLitres} L`
              : `${s.stockQuantity}`;
          return (
            <li key={s.id} className="flex flex-col gap-1.5">
              <div
                className={`flex justify-between gap-3 text-[15px] font-semibold ${alert ? "text-warn" : ""}`}
              >
                <span>{label}</span>
                <span className="whitespace-nowrap">{value}</span>
              </div>
              <div
                className={`h-2 overflow-hidden rounded-full ${alert ? "bg-[#fbd9cf]" : "bg-[#ece7e2]"}`}
                role="meter"
                aria-label={`${stockName(s)} stock`}
                aria-valuemin={0}
                aria-valuemax={s.minStockLevel * 4}
                aria-valuenow={s.stockQuantity}
              >
                <div
                  className={`h-full rounded-full ${alert ? "bg-warn" : "bg-leaf"}`}
                  style={{ width: `${Math.round(stockFraction(s) * 100)}%` }}
                />
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
