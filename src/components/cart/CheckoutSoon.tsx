"use client";

import Link from "next/link";
import { WhatsAppIcon } from "@/components/ui/icons";
import { formatNaira } from "@/lib/money";
import { whatsappLink } from "@/lib/whatsapp";
import { useCart } from "./CartProvider";

/**
 * Until online checkout and payment are built, customers can send their cart
 * to the shop on WhatsApp. Prices are re-checked by staff when they confirm.
 */
export function CheckoutSoon({ whatsappNumber }: { whatsappNumber: string }) {
  const { cart } = useCart();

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

  const message = [
    "Hello Nest Foods, I would like to order:",
    ...cart.lines.map(
      (l) => `- ${l.quantity} × ${l.name}: ${formatNaira(l.lineTotalKobo)}`,
    ),
    cart.discount ? `Discount code ${cart.discount.code}: −${formatNaira(cart.discountKobo)}` : null,
    `Subtotal: ${formatNaira(cart.totalKobo)} (plus delivery)`,
  ]
    .filter(Boolean)
    .join("\n");

  return (
    <div className="flex flex-col gap-5">
      <p className="text-base leading-[1.55] text-muted">
        Online payment is coming soon. For now, send your order to us on
        WhatsApp and we will confirm it, with the delivery fee for your area.
      </p>

      <ul className="flex flex-col rounded-[18px] border border-line p-4">
        {cart.lines.map((l) => (
          <li
            key={`${l.kind}-${l.id}`}
            className="flex justify-between gap-3 border-b border-line py-2.5 last:border-0"
          >
            <span>
              {l.quantity} × {l.name}
            </span>
            <span className="font-semibold whitespace-nowrap">
              {formatNaira(l.lineTotalKobo)}
            </span>
          </li>
        ))}
        <li className="flex justify-between pt-3 text-[17px] font-bold">
          <span>Subtotal</span>
          <span>{formatNaira(cart.totalKobo)}</span>
        </li>
      </ul>

      {cart.canCheckout ? (
        <a
          href={whatsappLink(whatsappNumber, message)}
          target="_blank"
          rel="noopener noreferrer"
          className="flex min-h-12 items-center justify-center gap-2.5 rounded-[12px] bg-whatsapp px-6 py-3.5 font-semibold text-white hover:brightness-110"
        >
          <WhatsAppIcon size={22} />
          Send order on WhatsApp
        </a>
      ) : (
        <p role="alert" className="rounded-[10px] bg-warn-bg px-3 py-2.5 text-sm text-palm-hover">
          Your cart needs changes before you can order.{" "}
          <Link href="/cart" className="font-semibold underline">
            Go to your cart
          </Link>
        </p>
      )}
    </div>
  );
}
