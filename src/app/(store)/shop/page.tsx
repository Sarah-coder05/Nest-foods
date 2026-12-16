import type { Metadata } from "next";
import type { ContainerType } from "@/types";
import { AddToCartButton } from "@/components/product/AddToCartButton";
import { CartPanel } from "@/components/cart/CartPanel";
import { ShopCard } from "@/components/shop/ShopCard";
import { ShopFilters } from "@/components/shop/ShopFilters";
import { getPackages, getProducts } from "@/lib/data";
import { formatNaira } from "@/lib/money";
import {
  describeTiers,
  minimumLabel,
  priceSuffix,
  startingPrice,
} from "@/lib/packages";

export const metadata: Metadata = {
  title: "Shop palm oil",
  description:
    "Every size of pure palm oil, retail and wholesale. Bulk prices apply automatically.",
};

const containerLabel: Record<ContainerType, string> = {
  bottle: "Bottle",
  keg: "Keg",
  jerrycan: "Jerrycan",
};

export default async function ShopPage() {
  const [products, packages] = await Promise.all([getProducts(), getPackages()]);

  const retail = products.map((p) => (
    <ShopCard
      key={p.id}
      name={p.name}
      href={`/shop/${p.slug}`}
      photoUrl={p.photoUrl}
      badge="Retail"
      detail={containerLabel[p.container]}
      price={formatNaira(p.retailPriceKobo)}
      inStock={p.inStock}
      action={
        <AddToCartButton kind="product" id={p.id} inStock={p.inStock} />
      }
    />
  ));

  const wholesale = packages.map((pkg) => (
    <ShopCard
      key={pkg.id}
      name={pkg.name}
      photoUrl={null}
      badge={minimumLabel(pkg)}
      detail={
        pkg.unitsPerPackage === 1
          ? `${pkg.contents}, priced per ${pkg.unitName.singular}`
          : pkg.contents
      }
      price={`${formatNaira(startingPrice(pkg))} ${priceSuffix(pkg)}`}
      tiers={describeTiers(pkg)}
      inStock={pkg.inStock}
      action={
        <AddToCartButton kind="package" id={pkg.id} inStock={pkg.inStock} />
      }
    />
  ));

  return (
    <div className="mx-auto flex max-w-[1200px] flex-col gap-6 px-4 pt-8 pb-16 md:gap-7 md:px-6 md:pt-10">
      <div className="flex flex-col gap-2">
        <h1 className="font-display text-[36px] leading-[1.05] font-extrabold tracking-[-0.02em] md:text-5xl">
          Shop palm oil
        </h1>
        <p className="text-base text-muted md:text-[17px]">
          Every size, retail and wholesale. Prices update automatically for bulk
          orders.
        </p>
      </div>

      <ShopFilters retail={retail} wholesale={wholesale} aside={<CartPanel variant="aside" />} />
    </div>
  );
}
