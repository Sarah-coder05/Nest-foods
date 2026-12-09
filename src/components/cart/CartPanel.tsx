"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { checkDiscountCode } from "@/lib/actions/discount";
import { formatNaira } from "@/lib/money";
import { AlertIcon, CloseIcon, MinusIcon, PlusIcon } from "@/components/ui/icons";
import { useCart } from "./CartProvider";

/**
 * "Your cart". On the Shop page it sits beside the products on large screens
 * (`variant="aside"`); on /cart it is the whole page (`variant="page"`).
 */
export function CartPanel({ variant }: { variant: "aside" | "page" }) {
  const { cart, setQuantity, remove, applyDiscount } = useCart();
  const [code, setCode] = useState("");
  const [codeError, setCodeError] = useState<string | null>(null);
  const [checking, startChecking] = useTransition();

  const empty = cart.lines.length === 0;
  const frame =
    variant === "aside"
      ? "hidden lg:flex lg:sticky lg:top-6 rounded-[20px] border border-line p-[22px]"
      : "flex rounded-[20px] border border-line p-4 sm:p-[22px]";

  function onApply(e: React.FormEvent) {
    e.preventDefault();
    setCodeError(null);
    startChecking(async () => {
      const result = await checkDiscountCode(code);
      if (result.ok) {
        applyDiscount(result.discount);
        setCode("");
      } else {
        setCodeError(result.error);
      }
    });
  }

  return (
    <section aria-label="Your cart" className={`flex-col gap-4 ${frame}`}>
      {variant === "aside" && (
        <h2 className="font-display text-2xl font-extrabold">Your cart</h2>
      )}

      {empty ? (
        <p className="border-b border-line pb-3.5 text-[15px] text-muted">
          Your cart is empty.{" "}
          {variant === "page" ? (
            <Link href="/shop" className="font-semibold text-palm underline">
              Shop palm oil
            </Link>
          ) : (
            "Add a size or a wholesale pack to get started."
          )}
        </p>
      ) : (
        <ul className="flex flex-col">
          {cart.lines.map((line) => (
            <li
              key={`${line.kind}-${line.id}`}
              className="flex flex-col gap-2.5 border-b border-line py-3.5 first:pt-0"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="font-semibold">{line.name}</div>
                  <div className="text-sm text-muted">
                    {formatNaira(line.unitPriceKobo)} each
                  </div>
                </div>
                <div className="font-semibold whitespace-nowrap">
                  {formatNaira(line.lineTotalKobo)}
                </div>
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1" role="group" aria-label={`Quantity of ${line.name}`}>
                  <button
                    type="button"
                    onClick={() => setQuantity(line.kind, line.id, line.quantity - 1)}
                    aria-label={`One less ${line.name}`}
                    className="flex size-11 cursor-pointer items-center justify-center rounded-[10px] border border-line-strong hover:border-ink"
                  >
                    <MinusIcon size={18} />
                  </button>
                  <span className="w-10 text-center font-semibold" aria-live="polite">
                    {line.quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuantity(line.kind, line.id, line.quantity + 1)}
                    aria-label={`One more ${line.name}`}
                    className="flex size-11 cursor-pointer items-center justify-center rounded-[10px] bg-palm text-white hover:bg-palm-hover"
                  >
                    <PlusIcon size={18} />
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => remove(line.kind, line.id)}
                  className="flex min-h-11 cursor-pointer items-center gap-1 px-2 text-sm font-medium text-muted hover:text-ink"
                >
                  <CloseIcon size={16} />
                  Remove
                </button>
              </div>

              {line.problem && (
                <div
                  role="alert"
                  className="flex gap-2.5 rounded-[10px] bg-warn-bg px-3 py-2.5 text-sm leading-[1.45] text-palm-hover"
                >
                  <AlertIcon size={18} className="mt-px flex-none" />
                  <span>{line.problem}</span>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      {!empty && (
        <form onSubmit={onApply} className="flex flex-col gap-1.5">
          <label htmlFor={`code-${variant}`} className="text-sm font-semibold">
            Discount code
          </label>
          <div className="flex gap-2">
            <input
              id={`code-${variant}`}
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="e.g. FESTIVE"
              autoCapitalize="characters"
              autoComplete="off"
              className="min-h-11 min-w-0 flex-1 rounded-[10px] border border-line-strong px-3 text-[15px] uppercase placeholder:normal-case"
            />
            <button
              type="submit"
              disabled={checking || !code.trim()}
              className="min-h-11 cursor-pointer rounded-[10px] border border-line-strong bg-white px-4 text-sm font-semibold hover:border-ink disabled:cursor-default disabled:opacity-60"
            >
              {checking ? "Checking" : "Apply"}
            </button>
          </div>
          {codeError && (
            <p role="alert" className="text-sm text-warn">
              {codeError}
            </p>
          )}
        </form>
      )}

      <div className="flex flex-col gap-2">
        {cart.discount && (
          <div className="flex items-center justify-between text-[15px] text-leaf">
            <span className="flex items-center gap-2">
              Discount ({cart.discount.code})
              <button
                type="button"
                onClick={() => applyDiscount(null)}
                className="min-h-11 cursor-pointer px-1 text-sm text-muted underline"
              >
                Remove
              </button>
            </span>
            <span>−{formatNaira(cart.discountKobo)}</span>
          </div>
        )}
        <div className="flex justify-between text-[17px] font-bold">
          <span>Subtotal</span>
          <span>{formatNaira(cart.totalKobo)}</span>
        </div>
        <p className="text-[13px] text-muted">
          Delivery fee is added when you choose your area.
        </p>
      </div>

      {cart.canCheckout ? (
        <Link
          href="/checkout"
          className="flex min-h-12 items-center justify-center rounded-[12px] bg-palm p-[15px] font-semibold text-white hover:bg-palm-hover"
        >
          Checkout
        </Link>
      ) : (
        <button
          type="button"
          disabled
          className="min-h-12 rounded-[12px] bg-[#e7e2dd] p-[15px] font-semibold text-muted"
        >
          Checkout
        </button>
      )}
    </section>
  );
}
