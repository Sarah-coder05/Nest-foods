import "server-only";
import type { Product, ProductAdmin } from "@/types";
import { sampleProducts } from "./sample/products";

/** Strip admin-only fields (cost price, exact stock) before anything leaves the server. */
function toPublicProduct(p: ProductAdmin): Product {
  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    sizeLitres: p.sizeLitres,
    container: p.container,
    photoUrl: p.photoUrl,
    retailPriceKobo: p.retailPriceKobo,
    wholesalePriceKobo: p.wholesalePriceKobo,
    inStock: p.stockQuantity > 0,
    featured: p.featured,
    sortOrder: p.sortOrder,
  };
}

/** All active products for the storefront, in display order. */
export async function getProducts(): Promise<Product[]> {
  return sampleProducts
    .filter((p) => p.active)
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map(toPublicProduct);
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
