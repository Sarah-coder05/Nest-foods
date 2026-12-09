import type { ContainerType, Product } from "@/types";
import { PhotoSlot } from "@/components/ui/PhotoSlot";
import { formatNaira } from "@/lib/money";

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
          {product.name}
        </h3>
        <span className="text-[13px] text-muted">{label}</span>
      </div>

      <p className="font-display text-xl font-extrabold sm:text-2xl">
        {formatNaira(product.retailPriceKobo)}
      </p>

      {/* Add to cart is wired up with the cart feature. */}
      {product.inStock ? (
        <button
          type="button"
          className="mt-auto min-h-11 cursor-pointer rounded-[10px] bg-palm px-3 py-3 text-[15px] font-semibold text-white hover:bg-palm-hover"
        >
          Add to cart
        </button>
      ) : (
        <button
          type="button"
          disabled
          className="mt-auto min-h-11 rounded-[10px] bg-warn-bg px-3 py-3 text-[15px] font-semibold text-warn"
        >
          Out of stock
        </button>
      )}
    </article>
  );
}
