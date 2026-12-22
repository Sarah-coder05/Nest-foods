import type { Metadata } from "next";
import Link from "next/link";
import { OrderStatusPill } from "@/components/orders/OrderStatusPill";
import { requireStaff } from "@/lib/auth";
import { getOnlineOrders, type OrderListItem } from "@/lib/data/orders";
import { formatNaira } from "@/lib/money";
import { lagosDateTime } from "@/lib/orders";

export const metadata: Metadata = { title: "Orders" };

/**
 * Online orders. Owners see them all; a sales person sees only the orders an
 * owner passed to them (the database decides).
 */
export default async function OrdersPage() {
  const me = await requireStaff();
  const owner = me.role === "super_admin";
  const { open, closed } = await getOnlineOrders();

  const checkPayment = open.filter((o) => o.status === "received" && !o.paid && o.proofSent);
  const waiting = open.filter((o) => o.status === "received" && !o.paid && !o.proofSent);
  const inProgress = open.filter((o) => o.paid || o.status !== "received");

  return (
    <div className="mx-auto flex max-w-[1060px] flex-col gap-4 px-4 py-6 md:gap-5 md:px-7 md:py-8">
      <div>
        <h1 className="font-display text-[28px] leading-tight font-extrabold md:text-[32px]">Orders</h1>
        <p className="text-[15px] text-muted">
          {owner
            ? "Online orders from the website. Check the payment, then pack and send, or pass an order to a sales person."
            : "Online orders the owners passed to you."}
        </p>
      </div>

      {owner && (
        <OrderSection
          title="Check payment"
          hint="The customer sent a transfer screenshot. Confirm once the money is in the account."
          orders={checkPayment}
          empty="Nothing to check."
        />
      )}
      <OrderSection
        title="To pack and send"
        orders={inProgress}
        empty={owner ? "No paid orders waiting." : "No orders for you right now."}
      />
      {owner && (
        <OrderSection
          title="Waiting for payment"
          hint="The stock is held for these. Cancel any the customer will not pay for, to free it."
          orders={waiting}
          empty="None."
        />
      )}
      <OrderSection title="Recently finished" orders={closed} empty="None yet." muted />
    </div>
  );
}

function OrderSection({
  title,
  hint,
  orders,
  empty,
  muted,
}: {
  title: string;
  hint?: string;
  orders: OrderListItem[];
  empty: string;
  muted?: boolean;
}) {
  return (
    <section className="flex flex-col gap-1 rounded-[18px] border border-line bg-white p-4 md:p-5">
      <h2 className="flex items-center gap-2 text-lg font-bold">
        {title}
        {!muted && orders.length > 0 && (
          <span className="rounded-full bg-palm px-2 py-0.5 text-[13px] font-bold text-white">{orders.length}</span>
        )}
      </h2>
      {hint && <p className="text-sm text-muted">{hint}</p>}
      {orders.length === 0 ? (
        <p className="py-2 text-[15px] text-muted">{empty}</p>
      ) : (
        <ul>
          {orders.map((o) => (
            <li key={o.id} className="border-t border-line">
              <Link
                href={`/admin/orders/${o.number}`}
                className="flex flex-wrap items-center gap-x-4 gap-y-1.5 py-3.5 hover:bg-admin-bg"
              >
                <div className="min-w-[200px] flex-1">
                  <div className="flex flex-wrap items-center gap-2 font-semibold">
                    #{o.number} · {o.customerName}
                    <OrderStatusPill status={o.status} paid={o.paid} proofSent={o.proofSent} />
                  </div>
                  <div className="text-sm text-muted">
                    {o.items} · {o.fulfilment === "pickup" ? "Pickup" : `Delivery, ${o.deliveryArea ?? ""}`} ·{" "}
                    {lagosDateTime(o.createdAt)}
                    {o.handledBy && ` · ${o.handledBy}`}
                  </div>
                </div>
                <span className="font-bold">{formatNaira(o.totalKobo)}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
