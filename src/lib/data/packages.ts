import "server-only";
import type { Package } from "@/types";
import { sampleProducts } from "./sample/products";
import { samplePackages } from "./sample/packages";

/** All active wholesale packages, in display order. */
export async function getPackages(): Promise<Package[]> {
  return samplePackages
    .filter((p) => p.active)
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((p) => {
      const product = sampleProducts.find((s) => s.id === p.productId);
      const unitsNeeded = p.unitsPerPackage * p.minimumOrder;
      return {
        ...p,
        inStock: !!product && product.active && product.stockQuantity >= unitsNeeded,
      };
    });
}

export async function getPackageBySlug(slug: string): Promise<Package | null> {
  const packages = await getPackages();
  return packages.find((p) => p.slug === slug) ?? null;
}
