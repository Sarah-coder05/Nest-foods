"use client";

import { useActionState } from "react";
import { trackOrder, type TrackResult } from "@/lib/actions/track";
import type { TrackedOrder } from "@/lib/data/tracking";
import { formatNaira } from "@/lib/money";
import { orderSteps, statusLabel } from "@/lib/orders";
import { AlertIcon, CheckIcon } from "@/components/ui/icons";

const initial: TrackResult = { state: "idle" };

const inputClass =
  "min-h-12 w-full rounded-[10px] border border-line-strong px-3.5 text-base placeholder:text-[#a8a29e] focus:border-ink focus:outline-none";

/** Order number + phone form, with the order's progress shown underneath. */
export function TrackOrderForm() {
  const [result, action, pending] = useActionState(trackOrder, initial);
  const prev = result.state === "error" ? result : null;

  return (
    <div className="flex flex-col gap-6">
      <form
        action={action}
        className="flex flex-col gap-4 rounded-[20px] border border-line p-4 sm:p-[22px]"
      >
        <div className="flex flex-col gap-1.5">
          <label htmlFor="track-number" className="text-sm font-semibold">
            Order number
          </label>
          <input
            id="track-number"
            name="number"
            type="text"
            required
            defaultValue={prev?.number}
            placeholder="e.g. NF-1044"
            autoCapitalize="characters"
            autoComplete="off"
            className={`${inputClass} uppercase placeholder:normal-case`}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="track-phone" className="text-sm font-semibold">
            Phone number used for the order
          </label>
          <input
            id="track-phone"
            name="phone"
            type="tel"
            inputMode="tel"
            required
            defaultValue={prev?.phone}
            placeholder="e.g. 0803 123 4567"
            autoComplete="tel"
            className={inputClass}
          />
        </div>

        {prev && (
          <div
            role="alert"
            className="flex gap-2.5 rounded-[10px] bg-warn-bg px-3 py-2.5 text-sm leading-[1.45] text-palm-hover"
          >
            <AlertIcon size={18} className="mt-px flex-none" />
            <span>{prev.message}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={pending}
          className="flex min-h-12 cursor-pointer items-center justify-center rounded-[12px] bg-palm p-[15px] font-semibold text-white hover:bg-palm-hover disabled:cursor-default disabled:opacity-70"
        >
          {pending ? "Checking" : "Track order"}
        </button>
      </form>

      {result.state === "found" && <OrderProgress order={result.order} />}
    </div>
  );
}

export function OrderProgress({ order }: { order: TrackedOrder }) {
  const cancelled = order.status === "cancelled";
  const steps = orderSteps(order.fulfilment);
  const current = steps.indexOf(order.status);

  return (
    <section
      aria-live="polite"
      aria-label={`Order ${order.number}`}
      className="flex flex-col gap-5 rounded-[20px] border border-line p-4 sm:p-[22px]"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-display text-2xl font-extrabold">{order.number}</h2>
        <span
          className={`rounded-full px-3 py-1 text-sm font-semibold ${
            cancelled
              ? "bg-warn-bg text-warn"
              : order.status === "completed"
                ? "bg-leaf text-white"
                : "bg-leaf-pill text-leaf"
          }`}
        >
          {statusLabel[order.status]}
        </span>
      </div>

      {cancelled ? (
        <p className="rounded-[10px] bg-warn-bg px-3 py-2.5 text-[15px] leading-[1.45] text-palm-hover">
          This order was cancelled. If you weren&apos;t expecting this, message
          us on WhatsApp and we&apos;ll help.
        </p>
      ) : (
        <ol className="flex flex-col">
          {steps.map((step, i) => {
            const done = i <= current;
            const isCurrent = i === current;
            const last = i === steps.length - 1;
            return (
              <li key={step} className="flex gap-3">
                <div className="flex flex-col items-center">
                  <span
                    className={`flex size-7 flex-none items-center justify-center rounded-full border-2 ${
                      done ? "border-leaf bg-leaf text-white" : "border-line-strong bg-white"
                    }`}
                  >
                    {done && <CheckIcon size={16} />}
                  </span>
                  {!last && (
                    <span
                      className={`w-0.5 flex-1 ${i < current ? "bg-leaf" : "bg-line-strong"}`}
                    />
                  )}
                </div>
                <div className={`pt-0.5 ${last ? "" : "pb-5"}`}>
                  <div
                    className={`font-semibold ${done ? "text-ink" : "text-muted"}`}
                    aria-current={isCurrent ? "step" : undefined}
                  >
                    {statusLabel[step]}
                  </div>
                  {isCurrent && (
                    <div className="text-sm text-muted">{stepHint(step, order)}</div>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      )}

      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 border-t border-line pt-4 text-[15px]">
        <dt className="text-muted">Items</dt>
        <dd className="text-right font-medium">{order.items}</dd>
        <dt className="text-muted">{order.fulfilment === "delivery" ? "Delivery" : "Pickup"}</dt>
        <dd className="text-right font-medium">
          {order.fulfilment === "delivery" ? (order.deliveryArea ?? "Delivery") : "From our shop"}
        </dd>
        <dt className="font-semibold">Items total</dt>
        <dd className="text-right font-semibold">{formatNaira(order.totalKobo)}</dd>
      </dl>
    </section>
  );
}

function stepHint(step: TrackedOrder["status"], order: TrackedOrder): string {
  switch (step) {
    case "received":
      return "We have your order and will confirm it shortly.";
    case "confirmed":
      return "Your order is confirmed. We're getting it ready.";
    case "packed":
      return order.fulfilment === "delivery"
        ? "Packed and waiting for the rider."
        : "Packed. We'll tell you when it's ready to collect.";
    case "out_for_delivery":
      return `On its way to ${order.deliveryArea ?? "you"}.`;
    case "ready_for_pickup":
      return "Ready to collect from our shop.";
    case "completed":
      return "Delivered. Thank you for buying from us.";
    default:
      return "";
  }
}
