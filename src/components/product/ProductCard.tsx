import Link from "next/link";
import type { ContainerType, Product } from "@/types";
import { PhotoSlot } from "@/components/ui/PhotoSlot";
import { formatNaira } from "@/lib/money";
import { AddToCartButton } from "./AddToCartButton";

const containerLabel: Record<ContainerType, string> = {
  bottle: "Bottle",
  keg: "Keg",
  jerrycan: "Jerrycan",
};

export function ProductCard({ product }: { product: Product }) {
  const label = containerLabel[product.container];

  return (
    <article className="flex flex-col gap-3 rounded-[18px] border border-line p-2.5 sm:p-3.5">
      <PhotoSlot
        src={product.photoUrl}
        alt={product.name}
        placeholder={`${product.sizeLitres}L ${label.toLowerCase()} photo`}
        sizes="(min-width: 1024px) 270px, (min-width: 640px) 45vw, 50vw"
        tone="tint"
        className="aspect-square rounded-[12px]"
      />

      <div className="flex flex-wrap items-baseline justify-between gap-x-2">
        <h3 className="text-[15px] font-semibold sm:text-[17px]">
          <Link
            href={`/shop/${product.slug}`}
            className="underline-offset-2 hover:underline"
          >
            {product.name}
          </Link>
        </h3>
        <span className="text-[13px] text-muted">{label}</span>
      </div>

      <p className="font-display text-xl font-extrabold sm:text-2xl">
        {formatNaira(product.retailPriceKobo)}
      </p>

      <AddToCartButton kind="product" id={product.id} inStock={product.inStock} />
    </article>
  );
}
