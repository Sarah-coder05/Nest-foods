import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { ProductIllustration } from "@/components/product/ProductIllustration";

/**
 * One item on the Shop page (a retail size or a wholesale package).
 * Phone: picture on the left, details on the right, so the list stays short.
 * sm and up: picture on top, as in the design.
 */
export function ShopCard({
  name,
  photoUrl,
  badge,
  detail,
  price,
  href,
  tiers,
  inStock,
  action,
}: {
  name: string;
  /** Product page, for retail sizes. */
  href?: string;
  photoUrl: string | null;
  badge: string;
  detail: string;
  price: string;
  tiers?: string[];
  inStock: boolean;
  action: ReactNode;
}) {
  return (
    <article className="flex gap-3 rounded-[18px] border border-line p-3 sm:flex-col sm:gap-2.5 sm:p-3.5">
      <div
        className={`relative flex aspect-square w-24 shrink-0 self-start items-center justify-center overflow-hidden rounded-[12px] sm:aspect-[4/3] sm:w-full sm:self-auto ${
          inStock ? "bg-tint" : "bg-disabled opacity-55"
        }`}
      >
        {photoUrl ? (
          <Image
            src={photoUrl}
            alt={name}
            fill
            sizes="(min-width: 640px) 280px, 96px"
            className="object-cover"
          />
        ) : (
          <>
            <span className="sm:hidden">
              <ProductIllustration size={40} />
            </span>
            <span className="hidden sm:block">
              <ProductIllustration size={64} />
            </span>
          </>
        )}
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-2 sm:gap-2.5">
        <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1">
          <h3 className="text-base font-semibold sm:text-[17px]">
            {href ? (
              <Link href={href} className="underline-offset-2 hover:underline">
                {name}
              </Link>
            ) : (
              name
            )}
          </h3>
          <span className="rounded-full bg-leaf-pill px-2 py-1 text-xs font-semibold whitespace-nowrap text-leaf">
            {badge}
          </span>
        </div>
        <p className="text-sm text-muted">{detail}</p>
        <p className="font-display text-xl font-extrabold sm:text-[22px]">
          {price}
        </p>
        {tiers && tiers.length > 1 && (
          <ul className="rounded-[8px] bg-leaf-soft px-2.5 py-2 text-[13px] leading-[1.45] text-leaf">
            {tiers.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        )}
        <div className="mt-auto pt-1">{action}</div>
      </div>
    </article>
  );
}
