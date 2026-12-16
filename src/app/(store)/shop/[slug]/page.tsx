import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ContainerType } from "@/types";
import { AddToCartButton } from "@/components/product/AddToCartButton";
import { ProductBuyBox } from "@/components/product/ProductBuyBox";
import { ProductIllustration } from "@/components/product/ProductIllustration";
import { PhotoSlot } from "@/components/ui/PhotoSlot";
import { ChevronLeftIcon, DropIcon, ShopIcon, TruckIcon } from "@/components/ui/icons";
import { getPackages, getProductBySlug, getProducts } from "@/lib/data";
import { formatNaira } from "@/lib/money";
import { describeTiers, minimumLabel } from "@/lib/packages";

const containerLabel: Record<ContainerType, string> = {
  bottle: "Bottle",
  keg: "Keg",
  jerrycan: "Jerrycan",
};

const whyOurOil = [
  {
    icon: DropIcon,
    title: "100% pure, nothing added",
    text: "Straight from the 25L jerrycan into a clean, sealed container. No additives.",
  },
  {
    icon: ShopIcon,
    title: "Repackaged with care in Abuja",
    text: "We fill and seal every bottle ourselves, so you get the same oil we sell in our shop.",
  },
  {
    icon: TruckIcon,
    title: "Delivered or ready to collect",
    text: "Delivery across Abuja, with the fee shown for your area at checkout, or pick up from the shop.",
  },
];

export async function generateStaticParams() {
  const products = await getProducts();
  return products.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/shop/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) return { title: "Product not found" };
  return {
    title: product.name,
    description: `${product.name} (${containerLabel[product.container].toLowerCase()}), ${formatNaira(product.retailPriceKobo)}. 100% pure palm oil from Nest Foods, Abuja.`,
  };
}

export default async function ProductPage({ params }: PageProps<"/shop/[slug]">) {
  const { slug } = await params;
  const [product, packages] = await Promise.all([getProductBySlug(slug), getPackages()]);
  if (!product) notFound();

  const label = containerLabel[product.container];
  const bulk = packages.filter((p) => p.productId === product.id);

  return (
    <div className="mx-auto flex max-w-[1100px] flex-col gap-6 px-4 pt-4 pb-16 md:px-6 md:pt-8">
      <Link
        href="/shop"
        className="-ml-1 flex min-h-11 w-fit items-center gap-1 px-1 text-[15px] font-medium text-muted hover:text-ink"
      >
        <ChevronLeftIcon size={18} />
        All sizes
      </Link>

      <div className="grid gap-6 md:grid-cols-2 md:gap-10">
        {product.photoUrl ? (
          <PhotoSlot
            src={product.photoUrl}
            alt={product.name}
            placeholder=""
            sizes="(min-width: 768px) 520px, 100vw"
            tone="tint"
            preload
            className={`aspect-square rounded-[24px] ${product.inStock ? "" : "opacity-55"}`}
          />
        ) : (
          <div
            className={`flex aspect-[4/3] items-center justify-center rounded-[24px] md:aspect-square ${
              product.inStock ? "bg-tint" : "bg-disabled opacity-55"
            }`}
          >
            <ProductIllustration size={120} />
          </div>
        )}

        <div className="flex flex-col gap-5">
          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap gap-2">
              <span className="rounded-full bg-leaf-pill px-2.5 py-1 text-xs font-semibold text-leaf">
                {product.sizeLitres}L {label.toLowerCase()}
              </span>
              {!product.inStock && (
                <span className="rounded-full bg-warn-bg px-2.5 py-1 text-xs font-semibold text-warn">
                  Out of stock
                </span>
              )}
            </div>
            <h1 className="font-display text-[32px] leading-[1.1] font-extrabold tracking-[-0.02em] md:text-[44px]">
              {product.name}
            </h1>
            <p className="font-display text-[28px] font-extrabold md:text-[32px]">
              {formatNaira(product.retailPriceKobo)}
            </p>
          </div>

          <ProductBuyBox
            productId={product.id}
            name={product.name}
            unitPriceKobo={product.retailPriceKobo}
            inStock={product.inStock}
          />

          {bulk.map((pkg) => (
            <section
              key={pkg.id}
              aria-label={`Buy in bulk: ${pkg.name}`}
              className="flex flex-col gap-3 rounded-[18px] bg-leaf-soft p-4"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="font-semibold text-leaf">Buying in bulk? {pkg.name}</h2>
                <span className="rounded-full bg-white px-2 py-1 text-xs font-semibold whitespace-nowrap text-leaf">
                  {minimumLabel(pkg)}
                </span>
              </div>
              <ul className="text-sm leading-[1.5] text-leaf">
                {describeTiers(pkg).map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
              <div className="sm:max-w-[240px]">
                <AddToCartButton kind="package" id={pkg.id} inStock={pkg.inStock} />
              </div>
            </section>
          ))}
        </div>
      </div>

      <section className="flex flex-col gap-4 pt-4 md:pt-8">
        <h2 className="font-display text-[26px] font-extrabold md:text-[32px]">Why our oil</h2>
        <ul className="grid gap-3 md:grid-cols-3 md:gap-5">
          {whyOurOil.map(({ icon: Icon, title, text }) => (
            <li key={title} className="flex gap-3 rounded-[18px] bg-tint p-4 md:flex-col md:p-5">
              <span className="shrink-0 text-leaf">
                <Icon size={28} />
              </span>
              <div className="flex flex-col gap-1">
                <h3 className="font-semibold">{title}</h3>
                <p className="text-[15px] leading-normal text-muted">{text}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
