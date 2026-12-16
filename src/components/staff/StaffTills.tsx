import type { StaffTill } from "@/lib/data/staff";
import { formatNaira } from "@/lib/money";

/** "Sales by staff · Today": table on large screens, a list on phones. */
export function StaffTills({ tills }: { tills: StaffTill[] }) {
  const total = tills.reduce(
    (t, r) => ({
      sales: t.sales + r.sales,
      cash: t.cash + r.cashKobo,
      pos: t.pos + r.posKobo,
      transfer: t.transfer + r.transferKobo,
      all: t.all + r.totalKobo,
    }),
    { sales: 0, cash: 0, pos: 0, transfer: 0, all: 0 },
  );

  return (
    <section className="flex flex-col gap-2 rounded-[18px] border border-line bg-white p-4 md:p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-lg font-bold">Sales by staff · Today</h2>
        <span className="text-sm text-muted">Use this to match each till at closing</span>
      </div>

      {tills.length === 0 ? (
        <p className="py-4 text-muted">No staff yet.</p>
      ) : (
        <>
          <ul className="md:hidden">
            {tills.map((t) => (
              <li key={t.staffId} className="flex justify-between gap-3 border-t border-line py-3">
                <div>
                  <div className="font-semibold">{t.name}</div>
                  <div className="text-sm text-muted">
                    {t.sales} {t.sales === 1 ? "sale" : "sales"} · Cash {formatNaira(t.cashKobo)} · POS{" "}
                    {formatNaira(t.posKobo)} · Transfer {formatNaira(t.transferKobo)}
                  </div>
                </div>
                <div className="font-bold whitespace-nowrap">{formatNaira(t.totalKobo)}</div>
              </li>
            ))}
            <li className="flex justify-between gap-3 border-t-2 border-line-strong py-3 font-bold">
              <span>All staff · {total.sales} sales</span>
              <span>{formatNaira(total.all)}</span>
            </li>
          </ul>

          <table className="hidden w-full text-left text-[15px] md:table">
            <thead>
              <tr className="text-sm text-muted">
                <th className="py-2 font-medium">Staff</th>
                <th className="py-2 font-medium">Sales</th>
                <th className="py-2 text-right font-medium">Cash</th>
                <th className="py-2 text-right font-medium">Moniepoint</th>
                <th className="py-2 text-right font-medium">Transfer</th>
                <th className="py-2 text-right font-medium">Total</th>
              </tr>
            </thead>
            <tbody>
              {tills.map((t) => (
                <tr key={t.staffId} className="border-t border-line">
                  <td className="py-3 font-semibold">{t.name}</td>
                  <td className="py-3">{t.sales}</td>
                  <td className="py-3 text-right">{formatNaira(t.cashKobo)}</td>
                  <td className="py-3 text-right">{formatNaira(t.posKobo)}</td>
                  <td className="py-3 text-right">{formatNaira(t.transferKobo)}</td>
                  <td className="py-3 text-right font-bold">{formatNaira(t.totalKobo)}</td>
                </tr>
              ))}
              <tr className="border-t-2 border-line-strong font-bold">
                <td className="py-3">All staff</td>
                <td className="py-3">{total.sales}</td>
                <td className="py-3 text-right">{formatNaira(total.cash)}</td>
                <td className="py-3 text-right">{formatNaira(total.pos)}</td>
                <td className="py-3 text-right">{formatNaira(total.transfer)}</td>
                <td className="py-3 text-right">{formatNaira(total.all)}</td>
              </tr>
            </tbody>
          </table>
        </>
      )}
    </section>
  );
}
