import type { Kobo } from "./money";

/**
 * "jerrycan" is a 25L keg of ours (also the bulk stock we buy in).
 * "refill" is 25L filled into the customer's own keg: it uses bulk stock and no container.
 */
export type ContainerType = "bottle" | "keg" | "jerrycan" | "refill";

/**
 * A product size as the storefront and sales staff see it.
 * Deliberately has no cost price: see `ProductAdmin`.
 */
export interface Product {
  id: string;
  slug: string;
  name: string;
  sizeLitres: number;
  container: ContainerType;
  /** Path or URL of the product photo. Null until the owners upload one. */
  photoUrl: string | null;
  retailPriceKobo: Kobo;
  wholesalePriceKobo: Kobo;
  inStock: boolean;
  /** Shown in "Best sellers" on the home page. */
  featured: boolean;
  sortOrder: number;
}

/** Admin-only view of a product. Never send this to the storefront or a sales-staff session. */
export interface ProductAdmin extends Product {
  costPriceKobo: Kobo;
  stockQuantity: number;
  minStockLevel: number;
  active: boolean;
}
