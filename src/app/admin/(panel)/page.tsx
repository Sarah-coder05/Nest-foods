import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Greeting, GreetingFallback } from "@/components/admin/Greeting";
import { LowStockAlert } from "@/components/admin/LowStockAlert";
import { OrdersToConfirm } from "@/components/admin/OrdersToConfirm";
import { StatCards } from "@/components/admin/StatCards";
import { StockLeft } from "@/components/admin/StockLeft";
import { TodaysSales } from "@/components/admin/TodaysSales";
import {
  getNewQuoteRequests,
  getOrdersToConfirm,
  getSalesSummary,
  getStockLevels,
  getTodaysSales,
} from "@/lib/data/admin";
import { requireSuperAdmin } from "@/lib/auth";

export const metadata: Metadata = { title: "At a glance" };

const quickActions = [
  { href: "/admin/sales/new", label: "+ Record a sale", primary: true },
  { href: "/admin/expenses/new", label: "+ Expense", primary: false },
  { href: "/admin/inventory/stock-in", label: "+ Stock in", primary: false },
];

/** Owner dashboard ("At a glance" in the design). */
export default async function AdminHomePage() {
  // Profit and cost figures: owners only. Sales staff are sent to their own screen.
  await requireSuperAdmin();

  const [stock, summary, toConfirm, quotes, sales] = await Promise.all([
    getStockLevels(),
    getSalesSummary(),
    getOrdersToConfirm(),
    getNewQuoteRequests(),
    getTodaysSales(),
  ]);

  return (
    <div className="mx-auto flex max-w-[1060px] flex-col gap-4 px-4 py-6 md:gap-5 md:px-7 md:py-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <Suspense fallback={<GreetingFallback />}>
          <Greeting />
        </Suspense>
        <div className="flex flex-wrap gap-2">
          {quickActions.map((a) => (
            <Link
              key={a.href}
              href={a.href}
              className={`flex min-h-11 items-center rounded-[10px] px-4 font-semibold ${
                a.primary
                  ? "bg-palm text-white hover:bg-palm-hover"
                  : "border border-line-strong bg-white text-ink hover:border-ink"
              }`}
            >
              {a.label}
            </Link>
          ))}
        </div>
      </div>

      <LowStockAlert stock={stock} />
      <StatCards summary={summary} />

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1fr)] md:gap-5">
        <StockLeft stock={stock} />
        <OrdersToConfirm orders={toConfirm} quotes={quotes} />
      </div>

      <TodaysSales sales={sales} />
    </div>
  );
}
