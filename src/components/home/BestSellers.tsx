import Link from "next/link";
import type { Product } from "@/types";
import { ProductCard } from "@/components/product/ProductCard";

export function BestSellers({ products }: { products: Product[] }) {
  return (
    <section>
      <div className="mx-auto flex max-w-[1200px] flex-col gap-6 px-4 py-12 md:gap-7 md:px-6 md:py-16">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 className="font-display text-[30px] font-extrabold tracking-[-0.01em] md:text-[40px]">
            Best sellers
          </h2>
          <Link
            href="/shop"
            className="py-2.5 font-semibold text-palm underline hover:text-palm-hover"
          >
            See all sizes
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </div>
    </section>
  );
}
