import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import type { Package } from "@/types";
import { createPublicClient } from "@/lib/supabase/public";
import { CATALOG_TAG } from "./catalog-tags";
import { getProducts } from "./products";

/** All active wholesale packages with their tier prices, in display order. */
export async function getPackages(): Promise<Package[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag(CATALOG_TAG);

  const supabase = createPublicClient();
  const [{ data: rows, error }, products] = await Promise.all([
    supabase
      .from("packages")
      .select("id, slug, name, contents, product_id, units_per_package, unit_singular, unit_plural, minimum_order, active, sort_order, package_tiers(min_quantity, price_kobo)")
      .eq("active", true)
      .order("sort_order"),
    getProducts(),
  ]);
  if (error) throw new Error(`Could not load packages: ${error.message}`);

  const productById = new Map(products.map((p) => [p.id, p]));
  return (rows ?? [])
    .filter((p) => productById.has(p.product_id))
    .map((p) => ({
      id: p.id,
      slug: p.slug,
      name: p.name,
      contents: p.contents,
      productId: p.product_id,
      unitsPerPackage: p.units_per_package,
      unitName: { singular: p.unit_singular, plural: p.unit_plural },
      minimumOrder: p.minimum_order,
      tierPrices: ((p.package_tiers ?? []) as { min_quantity: number; price_kobo: number }[])
        .map((t) => ({ minQuantity: t.min_quantity, priceKobo: Number(t.price_kobo) }))
        .sort((a, b) => a.minQuantity - b.minQuantity),
      // The exact count is checked again when the sale is saved.
      inStock: productById.get(p.product_id)?.inStock ?? false,
      active: p.active,
      sortOrder: p.sort_order,
    }));
}

export async function getPackageBySlug(slug: string): Promise<Package | null> {
  const packages = await getPackages();
  return packages.find((p) => p.slug === slug) ?? null;
}
