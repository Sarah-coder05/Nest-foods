"use client";

import Link from "next/link";
import { useState } from "react";
import type { OrderRow } from "@/lib/data/admin";
import type { QuoteRequest } from "@/types";
import { formatNaira } from "@/lib/money";

const customerTypeBadge = { reseller: "Reseller", wholesale: "Wholesale", retail: null } as const;

function formatNeededBy(iso: string) {
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" }).format(
    new Date(`${iso}T00:00:00Z`),
  );
}

/**
 * New online orders and gift quotes. Confirming only changes this screen for
 * now; it is saved once orders live in the database.
 */
export function OrdersToConfirm({
  orders,
  quotes,
}: {
  orders: OrderRow[];
  quotes: QuoteRequest[];
}) {
  const [done, setDone] = useState<Set<string>>(new Set());
  const waiting = orders.length + quotes.length - done.size;
  const toggle = (n: string) =>
    setDone((prev) => {
      const next = new Set(prev);
      if (next.has(n)) next.delete(n);
      else next.add(n);
      return next;
    });

  return (
    <section className="flex flex-col gap-1 rounded-[18px] border border-line bg-white p-4 md:p-5">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="flex items-center gap-2 text-lg font-bold">
          New online orders to confirm
          {waiting > 0 && (
            <span className="rounded-full bg-palm px-2 py-0.5 text-[13px] font-bold text-white">
              {waiting}
            </span>
          )}
        </h2>
        <Link href="/admin/orders" className="py-2 text-sm font-semibold whitespace-nowrap text-palm underline">
          All orders
        </Link>
      </div>

      <ul>
        {orders.map((o) => {
          const badge = customerTypeBadge[o.customerType];
          const confirmed = done.has(o.number);
          return (
            <li key={o.number} className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-line py-3.5">
              <div className="min-w-[200px] flex-1">
                <div className="flex flex-wrap items-center gap-2 font-semibold">
                  #{o.number} · {o.customerName}
                  {badge && (
                    <span className="rounded-full bg-leaf-pill px-2 py-0.5 text-xs text-leaf">{badge}</span>
                  )}
                </div>
                <div className="text-sm text-muted">
                  {o.items} · {o.fulfilment}
                  {o.paymentNote && ` · ${o.paymentNote}`}
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span className="font-bold">{formatNaira(o.totalKobo)}</span>
                <button
                  type="button"
                  onClick={() => toggle(o.number)}
                  aria-pressed={confirmed}
                  className={`min-h-11 cursor-pointer rounded-[10px] px-4 font-semibold ${
                    confirmed ? "border border-leaf text-leaf" : "bg-leaf text-white hover:brightness-110"
                  }`}
                >
                  {confirmed ? "Confirmed" : "Confirm"}
                </button>
              </div>
            </li>
          );
        })}

        {quotes.map((q) => {
          const sent = done.has(q.number);
          return (
            <li key={q.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-line py-3.5">
              <div className="min-w-[200px] flex-1">
                <div className="flex flex-wrap items-center gap-2 font-semibold">
                  #{q.number} · {q.customerName}
                  <span className="rounded-full bg-warn-bg px-2 py-0.5 text-xs text-palm-hover">Gift quote</span>
                </div>
                <div className="text-sm text-muted">
                  {q.summary} · {q.occasion}, {formatNeededBy(q.neededBy)}
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span className="font-bold">Quote</span>
                <button
                  type="button"
                  onClick={() => toggle(q.number)}
                  aria-pressed={sent}
                  className="min-h-11 cursor-pointer rounded-[10px] border border-line-strong bg-white px-4 font-semibold hover:border-ink"
                >
                  {sent ? "Priced" : "Send price"}
                </button>
              </div>
            </li>
          );
        })}
      </ul>
      <p className="text-xs text-muted">Sample orders. Changes here are not saved yet.</p>
    </section>
  );
}
