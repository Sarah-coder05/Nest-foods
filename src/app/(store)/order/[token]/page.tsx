import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CopyButton } from "@/components/checkout/CopyButton";
import { ProofUpload } from "@/components/checkout/ProofUpload";
import { OrderProgress } from "@/components/track/TrackOrderForm";
import { WhatsAppIcon } from "@/components/ui/icons";
import { getSiteSettings } from "@/lib/data";
import { getOrderByToken } from "@/lib/data/tracking";
import { formatNaira } from "@/lib/money";
import { whatsappLink } from "@/lib/whatsapp";

export const metadata: Metadata = {
  title: "Your order",
  robots: { index: false, follow: false },
};

/** The customer's own order: how to pay, payment screenshot, and progress. Reached by the secret link from checkout. */
export default function OrderPage({ params }: { params: Promise<{ token: string }> }) {
  return (
    <div className="mx-auto flex max-w-[640px] flex-col gap-6 px-4 pt-8 pb-16 md:px-6 md:pt-10">
      <Suspense fallback={<p className="text-muted">Loading your order</p>}>
        <OrderDetails params={params} />
      </Suspense>
    </div>
  );
}

async function OrderDetails({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const [order, site] = await Promise.all([getOrderByToken(token), getSiteSettings()]);
  if (!order) notFound();

  const waitingForPayment = order.status === "received" && !order.paid;
  const firstName = order.customerName.split(" ")[0];
  const message = waitingForPayment
    ? `Hello Nest Food, I placed order ${order.number} (${formatNaira(order.totalKobo)}) on the website.`
    : `Hello Nest Food, about my order ${order.number}.`;

  return (
    <>
      <div className="flex flex-col gap-2">
        <h1 className="font-display text-[32px] leading-[1.05] font-extrabold tracking-[-0.02em] md:text-[44px]">
          {waitingForPayment ? `Thank you, ${firstName}` : `Order ${order.number}`}
        </h1>
        <p className="text-base text-muted md:text-[17px]">
          {waitingForPayment
            ? `Your order number is ${order.number}. We are holding your oil for you: pay below to confirm it.`
            : "Keep this page to see where your order is."}
        </p>
      </div>

      {waitingForPayment && (
        <section className="flex flex-col gap-4 rounded-[20px] border-2 border-palm p-4 sm:p-[22px]">
          <h2 className="text-lg font-bold">Pay {formatNaira(order.totalKobo)} by bank transfer</h2>
          <dl className="flex flex-col divide-y divide-line rounded-[14px] border border-line">
            <Row label="Bank" value={site.bankName} />
            <Row label="Account name" value={site.bankAccountName} />
            <Row label="Account number" value={site.bankAccountNumber} copy big />
            <Row label="Amount" value={formatNaira(order.totalKobo)} copy={String(order.totalKobo / 100)} big />
            <Row label="Transfer note" value={order.number} copy />
          </dl>
          <p className="text-[15px] leading-[1.5] text-muted">
            Write <b className="text-ink">{order.number}</b> in the transfer note (narration) so we can match your payment.
          </p>
          <ProofUpload token={token} alreadySent={order.proofSent} />
        </section>
      )}

      <OrderProgress order={order} />

      <section className="flex flex-col gap-3 rounded-[20px] border border-line p-4 sm:p-[22px]">
        <h2 className="text-lg font-bold">What you ordered</h2>
        <ul className="flex flex-col">
          {order.lines.map((l, i) => (
            <li key={i} className="flex justify-between gap-3 border-b border-line py-2.5">
              <span>
                {l.quantity} × {l.name}
              </span>
              <span className="font-semibold whitespace-nowrap">{formatNaira(l.lineTotalKobo)}</span>
            </li>
          ))}
          <li className="flex justify-between pt-2.5 text-[15px]">
            <span>{order.fulfilment === "pickup" ? "Pickup" : `Delivery, ${order.deliveryArea ?? ""}`}</span>
            <span>{order.deliveryFeeKobo === 0 ? "Free" : formatNaira(order.deliveryFeeKobo)}</span>
          </li>
          <li className="flex justify-between pt-2 text-[17px] font-bold">
            <span>Total</span>
            <span>{formatNaira(order.totalKobo)}</span>
          </li>
        </ul>
        <p className="text-[15px] leading-[1.5] text-muted">
          {order.fulfilment === "pickup"
            ? `Pick up from ${site.shopAddress}.`
            : `Delivering to ${order.deliveryAddress ?? ""}.`}
        </p>
      </section>

      <div className="flex flex-col gap-3">
        <a
          href={whatsappLink(site.whatsappNumber, message)}
          target="_blank"
          rel="noopener noreferrer"
          className="flex min-h-12 items-center justify-center gap-2.5 rounded-[12px] bg-whatsapp px-6 py-3.5 font-semibold text-white hover:brightness-110"
        >
          <WhatsAppIcon size={22} />
          Message us about this order
        </a>
        <p className="text-center text-sm text-muted">
          Save this page, or use your order number on{" "}
          <Link href="/track-order" className="font-semibold text-palm underline">
            Track order
          </Link>
          .
        </p>
      </div>
    </>
  );
}

function Row({ label, value, copy, big }: { label: string; value: string; copy?: boolean | string; big?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-3 px-3.5 py-2.5">
      <div className="min-w-0">
        <dt className="text-[13px] text-muted">{label}</dt>
        <dd className={`break-words ${big ? "text-xl font-bold tracking-wide" : "font-semibold"}`}>{value}</dd>
      </div>
      {copy && <CopyButton value={typeof copy === "string" ? copy : value} label={label.toLowerCase()} />}
    </div>
  );
}
