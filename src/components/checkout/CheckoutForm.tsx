"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import type { DeliveryArea, FulfilmentMethod } from "@/types";
import { FormError, inputClass, submitClass } from "@/components/auth/fields";
import { useCart } from "@/components/cart/CartProvider";
import { ShopIcon, TruckIcon } from "@/components/ui/icons";
import { placeOnlineOrder } from "@/lib/actions/checkout";
import { formatNaira } from "@/lib/money";

/**
 * Guest checkout: who you are, pickup or delivery, then place the order.
 * Payment is by bank transfer; the account details appear on the order page.
 * The server prices the order again; the totals here are only a preview.
 */
export function CheckoutForm({ areas, shopAddress }: { areas: DeliveryArea[]; shopAddress: string }) {
  const router = useRouter();
  const { cart, clear } = useCart();
  const [fulfilment, setFulfilment] = useState<FulfilmentMethod>("pickup");
  const [areaId, setAreaId] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [placed, setPlaced] = useState(false);
  const [pending, startTransition] = useTransition();
  // One id per checkout, so pressing the button twice on slow data saves one order.
  const [clientRef] = useState(() => crypto.randomUUID());

  if (placed) {
    return <p className="text-muted">Order placed. Opening your order</p>;
  }

  if (cart.lines.length === 0) {
    return (
      <p className="text-muted">
        Your cart is empty.{" "}
        <Link href="/shop" className="font-semibold text-palm underline">
          Shop palm oil
        </Link>
      </p>
    );
  }

  const area = areas.find((a) => a.id === areaId) ?? null;
  const feeKobo = fulfilment === "delivery" && area ? area.feeKobo : 0;
  const totalKobo = cart.subtotalKobo + feeKobo;

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setError(null);
    startTransition(async () => {
      const result = await placeOnlineOrder({
        lines: cart.lines.map(({ kind, id, quantity }) => ({ kind, id, quantity })),
        name: String(form.get("name") ?? ""),
        phone: String(form.get("phone") ?? ""),
        fulfilment,
        deliveryAreaId: areaId || undefined,
        address: String(form.get("address") ?? ""),
        note: String(form.get("note") ?? ""),
        clientRef,
      });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setPlaced(true);
      clear();
      router.push(`/order/${result.token}`);
    });
  }

  const choice = (value: FulfilmentMethod) =>
    `flex min-h-14 flex-1 cursor-pointer items-center gap-2.5 rounded-[12px] border px-3.5 font-semibold ${
      fulfilment === value ? "border-palm bg-tint text-palm" : "border-line-strong bg-white text-ink"
    }`;

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-6">
      <section className="flex flex-col gap-4 rounded-[20px] border border-line p-4 sm:p-[22px]">
        <h2 className="text-lg font-bold">Your details</h2>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="co-name" className="text-sm font-semibold">Full name</label>
          <input id="co-name" name="name" required autoComplete="name" maxLength={100} className={inputClass} />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="co-phone" className="text-sm font-semibold">Phone number</label>
          <input
            id="co-phone"
            name="phone"
            type="tel"
            inputMode="tel"
            required
            autoComplete="tel"
            placeholder="e.g. 0803 123 4567"
            className={inputClass}
          />
          <p className="text-[13px] text-muted">We call or WhatsApp this number about your order.</p>
        </div>
      </section>

      <section className="flex flex-col gap-4 rounded-[20px] border border-line p-4 sm:p-[22px]">
        <h2 className="text-lg font-bold">Pickup or delivery</h2>
        <div role="radiogroup" aria-label="Pickup or delivery" className="flex flex-col gap-2 sm:flex-row">
          <label className={choice("pickup")}>
            <input
              type="radio"
              name="fulfilment"
              value="pickup"
              checked={fulfilment === "pickup"}
              onChange={() => setFulfilment("pickup")}
              className="size-4 accent-palm"
            />
            <ShopIcon size={20} />
            Pick up at our shop
          </label>
          {areas.length > 0 && (
            <label className={choice("delivery")}>
              <input
                type="radio"
                name="fulfilment"
                value="delivery"
                checked={fulfilment === "delivery"}
                onChange={() => setFulfilment("delivery")}
                className="size-4 accent-palm"
              />
              <TruckIcon size={20} />
              Deliver to me
            </label>
          )}
        </div>

        {fulfilment === "pickup" ? (
          <p className="text-[15px] leading-[1.5] text-muted">
            Pick up from {shopAddress}. We tell you when it is ready.
          </p>
        ) : (
          <>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="co-area" className="text-sm font-semibold">Delivery area</label>
              <select
                id="co-area"
                required
                value={areaId}
                onChange={(e) => setAreaId(e.target.value)}
                className={`${inputClass} bg-white`}
              >
                <option value="" disabled>
                  Choose your area
                </option>
                {areas.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}: {a.feeKobo === 0 ? "free delivery" : formatNaira(a.feeKobo)}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="co-address" className="text-sm font-semibold">Delivery address</label>
              <textarea
                id="co-address"
                name="address"
                required
                rows={3}
                maxLength={300}
                autoComplete="street-address"
                placeholder="House number, street, landmark"
                className={`${inputClass} py-3`}
              />
            </div>
          </>
        )}
        {areas.length === 0 && (
          <p className="text-[13px] text-muted">For delivery, message us on WhatsApp.</p>
        )}

        <div className="flex flex-col gap-1.5">
          <label htmlFor="co-note" className="text-sm font-semibold">
            Note for us <span className="font-normal text-muted">(optional)</span>
          </label>
          <input id="co-note" name="note" maxLength={500} autoComplete="off" className={inputClass} />
        </div>
      </section>

      <section className="flex flex-col gap-3 rounded-[20px] border border-line p-4 sm:p-[22px]">
        <h2 className="text-lg font-bold">Your order</h2>
        <ul className="flex flex-col">
          {cart.lines.map((l) => (
            <li key={`${l.kind}-${l.id}`} className="flex justify-between gap-3 border-b border-line py-2.5">
              <span>
                {l.quantity} × {l.name}
              </span>
              <span className="font-semibold whitespace-nowrap">{formatNaira(l.lineTotalKobo)}</span>
            </li>
          ))}
          <li className="flex justify-between pt-2.5 text-[15px]">
            <span>Delivery</span>
            <span>
              {fulfilment === "pickup" ? "Pickup, free" : area ? formatNaira(feeKobo) : "Choose your area"}
            </span>
          </li>
          <li className="flex justify-between pt-2 text-[17px] font-bold">
            <span>Total</span>
            <span>{formatNaira(totalKobo)}</span>
          </li>
        </ul>
        <div className="rounded-[12px] bg-butter px-3.5 py-3 text-[15px] leading-[1.5]">
          <b>Pay by bank transfer.</b> After you place your order, we show our account details. Pay, then
          upload a screenshot of the transfer. We confirm your order once we see the money.
        </div>
      </section>

      <FormError message={error} />
      {cart.canCheckout ? (
        <button type="submit" disabled={pending} className={submitClass}>
          {pending ? "Placing your order" : `Place order, ${formatNaira(totalKobo)}`}
        </button>
      ) : (
        <p role="alert" className="rounded-[10px] bg-warn-bg px-3 py-2.5 text-sm text-palm-hover">
          Your cart needs changes before you can order.{" "}
          <Link href="/cart" className="font-semibold underline">
            Go to your cart
          </Link>
        </p>
      )}
    </form>
  );
}
