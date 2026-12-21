import type { SalesSummary } from "@/lib/data/admin";
import { formatNaira } from "@/lib/money";

function plural(n: number) {
  return `${n.toLocaleString("en-NG")} ${n === 1 ? "order" : "orders"}`;
}

/** Sales figures and profit. OWNER ONLY: never render for a sales-staff session. */
export function StatCards({ summary }: { summary: SalesSummary }) {
  const cards = [
    { label: "Today's sales", value: summary.today.totalKobo, note: plural(summary.today.orders) },
    { label: "This week", value: summary.week.totalKobo, note: plural(summary.week.orders) },
    { label: "This month", value: summary.month.totalKobo, note: plural(summary.month.orders) },
  ];

  return (
    <div className="grid grid-cols-2 gap-3 xl:grid-cols-4 xl:gap-4">
      {cards.map((c) => (
        <div key={c.label} className="rounded-[16px] border border-line bg-white p-4 md:p-[18px]">
          <div className="text-sm text-muted md:text-[15px]">{c.label}</div>
          <div className="mt-1 font-display text-[22px] font-extrabold md:text-[30px]">
            {formatNaira(c.value)}
          </div>
          <div className="mt-1 text-sm text-muted">{c.note}</div>
        </div>
      ))}
      <div className="rounded-[16px] bg-leaf p-4 text-white md:p-[18px]">
        <div className="text-sm md:text-[15px]">Profit this month</div>
        <div className="mt-1 font-display text-[22px] font-extrabold md:text-[30px]">
          {summary.month.profitKobo === null ? "Not yet" : formatNaira(summary.month.profitKobo)}
        </div>
        <div className="mt-1 text-sm text-leaf-text">
          {summary.month.profitKobo === null
            ? "Add cost prices to see profit"
            : "Sales − cost of oil − expenses"}
        </div>
      </div>
    </div>
  );
}
