"use client";

import { useState, useTransition } from "react";
import type { FulfilmentMethod, OrderStatus } from "@/types";
import { FormError, inputClass } from "@/components/auth/fields";
import { confirmPayment, moveOrder, passOrder, type OrderActionResult } from "@/lib/actions/orders";
import { nextStepLabel, orderSteps } from "@/lib/orders";

interface Props {
  orderId: string;
  status: OrderStatus;
  fulfilment: FulfilmentMethod;
  paid: boolean;
  proofSent: boolean;
  released: boolean;
  isOwner: boolean;
  handledById: string | null;
  salesStaff: { id: string; name: string }[];
}

const button =
  "flex min-h-12 cursor-pointer items-center justify-center rounded-[12px] px-5 font-semibold disabled:cursor-default disabled:opacity-70";

/** What can be done with an order right now. The database checks every step again. */
export function OrderActions(props: Props) {
  const { orderId, status, fulfilment, paid, proofSent, released, isOwner, handledById, salesStaff } = props;
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [cancelling, setCancelling] = useState(false);
  const [reason, setReason] = useState("");
  const [passTo, setPassTo] = useState(handledById ?? "");

  const closed = status === "completed" || status === "cancelled";
  if (closed) return null;

  const run = (fn: () => Promise<OrderActionResult>) => {
    setError(null);
    startTransition(async () => {
      const result = await fn();
      if (!result.ok) setError(result.error);
      else setCancelling(false);
    });
  };

  const steps = orderSteps(fulfilment);
  const next = steps[steps.indexOf(status) + 1];
  const waitingForPayment = status === "received" && !paid;

  return (
    <section className="flex flex-col gap-4 rounded-[18px] border border-line bg-white p-4 md:p-5">
      <h2 className="text-lg font-bold">What to do next</h2>

      {waitingForPayment ? (
        isOwner ? (
          <div className="flex flex-col gap-3">
            <p className="text-[15px] leading-[1.5] text-muted">
              {proofSent
                ? "Open the screenshot above, then check your bank app. Confirm only when the money is in the account."
                : "No screenshot yet. Confirm only when you see the money in the account."}
            </p>
            <button
              type="button"
              disabled={pending}
              onClick={() => run(() => confirmPayment(orderId))}
              className={`${button} bg-leaf text-white hover:brightness-110`}
            >
              {pending ? "Saving" : "Money received, confirm order"}
            </button>
          </div>
        ) : (
          <p className="text-[15px] text-muted">Waiting for the owners to confirm the payment.</p>
        )
      ) : (
        next && (
          <button
            type="button"
            disabled={pending}
            onClick={() => run(() => moveOrder(orderId, next))}
            className={`${button} bg-leaf text-white hover:brightness-110`}
          >
            {pending ? "Saving" : nextStepLabel(status, fulfilment)}
          </button>
        )
      )}

      {isOwner && (
        <div className="flex flex-col gap-1.5 border-t border-line pt-4">
          <label htmlFor="pass-to" className="text-sm font-semibold">
            Who handles this order
          </label>
          <div className="flex flex-wrap gap-2">
            <select
              id="pass-to"
              value={passTo}
              onChange={(e) => setPassTo(e.target.value)}
              className={`${inputClass} min-w-0 flex-1 bg-white`}
            >
              <option value="">The owners</option>
              {salesStaff.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
            <button
              type="button"
              disabled={pending || passTo === (handledById ?? "")}
              onClick={() => run(() => passOrder(orderId, passTo || null))}
              className={`${button} border border-line-strong bg-white hover:border-ink`}
            >
              Save
            </button>
          </div>
          <p className="text-[13px] text-muted">
            A sales person sees the order once it is passed to them, and can mark it packed, sent and delivered.
          </p>
        </div>
      )}

      {isOwner && !released && (
        <div className="flex flex-col gap-2 border-t border-line pt-4">
          {cancelling ? (
            <>
              <label htmlFor="cancel-reason" className="text-sm font-semibold">
                Why is it cancelled?
              </label>
              <input
                id="cancel-reason"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                maxLength={300}
                placeholder="e.g. Customer did not pay"
                className={inputClass}
              />
              {paid && <p className="text-sm text-warn">The customer has paid. Refund them after cancelling.</p>}
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={pending || reason.trim().length === 0}
                  onClick={() => run(() => moveOrder(orderId, "cancelled", reason))}
                  className={`${button} bg-warn text-white`}
                >
                  {pending ? "Saving" : "Cancel order"}
                </button>
                <button
                  type="button"
                  onClick={() => setCancelling(false)}
                  className={`${button} border border-line-strong bg-white hover:border-ink`}
                >
                  Keep order
                </button>
              </div>
            </>
          ) : (
            <button
              type="button"
              onClick={() => setCancelling(true)}
              className="min-h-11 cursor-pointer self-start text-sm font-semibold text-warn underline"
            >
              Cancel this order
            </button>
          )}
        </div>
      )}

      <FormError message={error} />
    </section>
  );
}
