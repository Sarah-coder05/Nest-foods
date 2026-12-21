import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import type { ContainerType, Product } from "@/types";
import { createPublicClient } from "@/lib/supabase/public";
import { CATALOG_TAG } from "./catalog-tags";

/**
 * All active products for the storefront and sale screen, in display order.
 * Public fields only: cost prices live in a table the public cannot read.
 * Cached for about a minute; every sale refreshes it straight away.
 */
export async function getProducts(): Promise<Product[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag(CATALOG_TAG);

  const supabase = createPublicClient();
  const [{ data: rows, error }, { data: availability, error: stockError }] = await Promise.all([
    supabase
      .from("products")
      .select("id, slug, name, size_litres, container, photo_url, retail_price_kobo, wholesale_price_kobo, featured, sort_order")
      .eq("active", true)
      .order("sort_order"),
    supabase.rpc("product_availability"),
  ]);
  if (error) throw new Error(`Could not load products: ${error.message}`);
  if (stockError) throw new Error(`Could not load stock: ${stockError.message}`);

  const inStock = new Map(
    ((availability ?? []) as { product_id: string; in_stock: boolean }[]).map((a) => [a.product_id, a.in_stock]),
  );

  return (rows ?? []).map((p) => ({
    id: p.id,
    slug: p.slug,
    name: p.name,
    sizeLitres: Number(p.size_litres),
    container: p.container as ContainerType,
    photoUrl: p.photo_url,
    retailPriceKobo: Number(p.retail_price_kobo),
    wholesalePriceKobo: Number(p.wholesale_price_kobo),
    inStock: inStock.get(p.id) ?? false,
    featured: p.featured,
    sortOrder: p.sort_order,
  }));
}

/** Products marked as featured, for "Best sellers" on the home page. */
export async function getBestSellers(): Promise<Product[]> {
  const products = await getProducts();
  return products.filter((p) => p.featured);
}

export async function getProductBySlug(slug: string): Promise<Product | null> {
  const products = await getProducts();
  return products.find((p) => p.slug === slug) ?? null;
}
