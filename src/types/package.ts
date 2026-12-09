import type { Kobo } from "./money";

/** Price per package once the quantity reaches `minQuantity`. */
export interface TierPrice {
  minQuantity: number;
  priceKobo: Kobo;
}

/** A wholesale package, for example "Jerrycan bulk" or "1L dozen". */
export interface Package {
  id: string;
  slug: string;
  name: string;
  /** Short description of what is inside, for example "12 × 1L bottles". */
  contents: string;
  /** The product this package is made of, and how many of it per package. */
  productId: string;
  unitsPerPackage: number;
  /** What one package is called, for messages like "Minimum order is 5 jerrycans". */
  unitName: { singular: string; plural: string };
  minimumOrder: number;
  /** Sorted by `minQuantity`, lowest first. The first tier starts at `minimumOrder`. */
  tierPrices: TierPrice[];
  /** True when there is enough product stock to fill the minimum order. */
  inStock: boolean;
  active: boolean;
  sortOrder: number;
}
