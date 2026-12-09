import Link from "next/link";
import type { OrderRow } from "@/lib/data/admin";
import { formatNaira } from "@/lib/money";

/** Table on large screens, a simple list on phones. */
export function TodaysSales({ sales }: { sales: OrderRow[] }) {
  return (
    <section className="flex flex-col gap-2 rounded-[18px] border border-line bg-white p-4 md:p-5">
      <div className="flex items-baseline justify-between">
        <h2 className="text-lg font-bold">Today&apos;s sales</h2>
        <Link href="/admin/reports" className="py-2 text-sm font-semibold text-palm underline">
          End-of-day report
        </Link>
      </div>

      {sales.length === 0 ? (
        <p className="py-4 text-muted">No sales yet today.</p>
      ) : (
        <>
          <ul className="md:hidden">
            {sales.map((s) => (
              <li key={s.number} className="flex justify-between gap-3 border-t border-line py-3">
                <div>
                  <div className="font-semibold">
                    {s.items} <span className="font-normal text-muted">· {s.channelLabel}</span>
                  </div>
                  <div className="text-sm text-muted">
                    {s.time} · {s.payment}
                    {s.staffName && ` · ${s.staffName}`}
                  </div>
                </div>
                <div className="font-bold whitespace-nowrap">{formatNaira(s.totalKobo)}</div>
              </li>
            ))}
          </ul>

          <table className="hidden w-full text-left text-[15px] md:table">
            <thead>
              <tr className="text-sm text-muted">
                <th className="py-2 font-medium">Time</th>
                <th className="py-2 font-medium">Channel</th>
                <th className="py-2 font-medium">Items</th>
                <th className="py-2 font-medium">Payment</th>
                <th className="py-2 font-medium">Staff</th>
                <th className="py-2 text-right font-medium">Amount</th>
              </tr>
            </thead>
            <tbody>
              {sales.map((s) => (
                <tr key={s.number} className="border-t border-line">
                  <td className="py-3">{s.time}</td>
                  <td className="py-3">{s.channelLabel}</td>
                  <td className="py-3">{s.items}</td>
                  <td className="py-3">{s.payment}</td>
                  <td className="py-3">{s.staffName ?? "—"}</td>
                  <td className="py-3 text-right font-bold">{formatNaira(s.totalKobo)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </section>
  );
}
