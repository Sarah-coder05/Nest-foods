import Link from "next/link";
import type { OrderRow } from "@/lib/data/admin";
import type { QuoteRequest } from "@/types";
import { formatNaira } from "@/lib/money";
import { whatsappLink } from "@/lib/whatsapp";

const customerTypeBadge = { reseller: "Reseller", wholesale: "Wholesale", retail: null } as const;

function formatNeededBy(iso: string) {
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" }).format(
    new Date(`${iso}T00:00:00Z`),
  );
}

/** New online orders waiting for a payment check, and new gift-pack quote requests. */
export function OrdersToConfirm({ orders, quotes }: { orders: OrderRow[]; quotes: QuoteRequest[] }) {
  const waiting = orders.length + quotes.length;

  return (
    <section className="flex flex-col gap-1 rounded-[18px] border border-line bg-white p-4 md:p-5">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="flex items-center gap-2 text-lg font-bold">
          New online orders to confirm
          {waiting > 0 && (
            <span className="rounded-full bg-palm px-2 py-0.5 text-[13px] font-bold text-white">{waiting}</span>
          )}
        </h2>
        <Link href="/admin/orders" className="py-2 text-sm font-semibold whitespace-nowrap text-palm underline">
          All orders
        </Link>
      </div>

      {waiting === 0 && <p className="py-2 text-[15px] text-muted">No new orders.</p>}

      <ul>
        {orders.map((o) => {
          const badge = customerTypeBadge[o.customerType];
          return (
            <li key={o.number} className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-line py-3.5">
              <div className="min-w-[200px] flex-1">
                <div className="flex flex-wrap items-center gap-2 font-semibold">
                  #{o.number} · {o.customerName}
                  {badge && <span className="rounded-full bg-leaf-pill px-2 py-0.5 text-xs text-leaf">{badge}</span>}
                </div>
                <div className="text-sm text-muted">
                  {o.items} · {o.fulfilment}
                  {o.paymentNote && ` · ${o.paymentNote}`}
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span className="font-bold">{formatNaira(o.totalKobo)}</span>
                <Link
                  href={`/admin/orders/${o.number}`}
                  className="flex min-h-11 items-center rounded-[10px] bg-leaf px-4 font-semibold text-white hover:brightness-110"
                >
                  Open
                </Link>
              </div>
            </li>
          );
        })}

        {quotes.map((q) => (
          <li key={q.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-line py-3.5">
            <div className="min-w-[200px] flex-1">
              <div className="flex flex-wrap items-center gap-2 font-semibold">
                #{q.number} · {q.customerName}
                <span className="rounded-full bg-warn-bg px-2 py-0.5 text-xs text-palm-hover">Gift quote</span>
              </div>
              <div className="text-sm text-muted">
                {q.summary} · {q.occasion}
                {q.neededBy && `, ${formatNeededBy(q.neededBy)}`}
              </div>
            </div>
            <a
              href={whatsappLink(q.customerPhone, `Hello ${q.customerName.split(" ")[0]}, this is Nest Food about your gift pack request ${q.number}.`)}
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-11 items-center rounded-[10px] border border-line-strong bg-white px-4 font-semibold hover:border-ink"
            >
              Send price
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
