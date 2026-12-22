import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { OrderActions } from "@/components/orders/OrderActions";
import { OrderStatusPill } from "@/components/orders/OrderStatusPill";
import { ChevronLeftIcon, WhatsAppIcon } from "@/components/ui/icons";
import { requireStaff } from "@/lib/auth";
import { displayPhone } from "@/lib/data/staff";
import { getOrderDetail, getSalesStaff } from "@/lib/data/orders";
import { formatNaira } from "@/lib/money";
import { lagosDateTime, statusLabel } from "@/lib/orders";
import { whatsappLink } from "@/lib/whatsapp";

export const metadata: Metadata = { title: "Order" };

/** One online order: customer, items, payment screenshot (owners), history and next step. */
export default async function OrderPage({ params }: { params: Promise<{ number: string }> }) {
  const me = await requireStaff();
  const isOwner = me.role === "super_admin";
  const { number } = await params;
  const [order, salesStaff] = await Promise.all([
    getOrderDetail(decodeURIComponent(number).toUpperCase(), { isOwner }),
    isOwner ? getSalesStaff() : Promise.resolve([]),
  ]);
  if (!order) notFound();

  const firstName = order.customerName.split(" ")[0];

  return (
    <div className="mx-auto flex max-w-[760px] flex-col gap-4 px-4 py-6 md:gap-5 md:px-7 md:py-8">
      <Link href="/admin/orders" className="flex min-h-11 items-center gap-1 self-start text-sm font-semibold text-muted">
        <ChevronLeftIcon size={18} /> All orders
      </Link>

      <div className="flex flex-wrap items-center gap-3">
        <h1 className="font-display text-[28px] leading-tight font-extrabold md:text-[32px]">#{order.number}</h1>
        <OrderStatusPill status={order.status} paid={order.paid} proofSent={order.proofSent} />
      </div>

      <section className="flex flex-col gap-3 rounded-[18px] border border-line bg-white p-4 md:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="text-lg font-bold">{order.customerName}</div>
            <div className="text-[15px] text-muted">{displayPhone(order.customerPhone)}</div>
          </div>
          <div className="flex gap-2">
            <a
              href={`tel:+${order.customerPhone}`}
              className="flex min-h-11 items-center rounded-[10px] border border-line-strong bg-white px-4 font-semibold hover:border-ink"
            >
              Call
            </a>
            <a
              href={whatsappLink(order.customerPhone, `Hello ${firstName}, this is Nest Food about your order ${order.number}.`)}
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-11 items-center gap-2 rounded-[10px] bg-whatsapp px-4 font-semibold text-white hover:brightness-110"
            >
              <WhatsAppIcon size={18} /> WhatsApp
            </a>
          </div>
        </div>
        <p className="text-[15px] leading-[1.5]">
          {order.fulfilment === "pickup" ? (
            <b>Pickup at the shop</b>
          ) : (
            <>
              <b>Delivery, {order.deliveryArea}:</b> {order.deliveryAddress}
            </>
          )}
        </p>
        {order.note && <p className="rounded-[10px] bg-butter px-3 py-2 text-[15px]">Note: {order.note}</p>}
        <p className="text-sm text-muted">
          Placed {lagosDateTime(order.createdAt)}
          {order.handledBy && ` · Handled by ${order.handledBy}`}
        </p>
      </section>

      <section className="flex flex-col gap-1 rounded-[18px] border border-line bg-white p-4 md:p-5">
        <h2 className="text-lg font-bold">Items</h2>
        <ul>
          {order.lines.map((l, i) => (
            <li key={i} className="flex justify-between gap-3 border-b border-line py-2.5">
              <span>
                {l.quantity} × {l.name}
              </span>
              <span className="font-semibold whitespace-nowrap">{formatNaira(l.lineTotalKobo)}</span>
            </li>
          ))}
          <li className="flex justify-between py-2 text-[15px]">
            <span>{order.fulfilment === "pickup" ? "Pickup" : "Delivery fee"}</span>
            <span>{formatNaira(order.deliveryFeeKobo)}</span>
          </li>
          <li className="flex justify-between text-[17px] font-bold">
            <span>Total</span>
            <span>{formatNaira(order.totalKobo)}</span>
          </li>
        </ul>
        <p className="pt-2 text-sm text-muted">
          Payment: bank transfer{order.paid ? ", received" : order.proofSent ? ", screenshot sent" : ", not paid yet"}
        </p>
        {order.proofUrl && (
          <a
            href={order.proofUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-1 flex min-h-11 items-center self-start rounded-[10px] border border-line-strong bg-white px-4 font-semibold hover:border-ink"
          >
            Open payment screenshot
          </a>
        )}
      </section>

      <OrderActions
        orderId={order.id}
        status={order.status}
        fulfilment={order.fulfilment}
        paid={order.paid}
        proofSent={order.proofSent}
        released={order.released}
        isOwner={isOwner}
        handledById={order.handledById}
        salesStaff={salesStaff}
      />

      <section className="flex flex-col gap-2 rounded-[18px] border border-line bg-white p-4 md:p-5">
        <h2 className="text-lg font-bold">History</h2>
        <ol className="flex flex-col gap-2">
          {order.history.map((h, i) => (
            <li key={i} className="text-[15px]">
              <b>{statusLabel[h.status]}</b>
              {h.note && ` · ${h.note}`}
              <span className="block text-sm text-muted">
                {lagosDateTime(h.at)}
                {h.by ? ` · ${h.by}` : " · Customer"}
              </span>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
