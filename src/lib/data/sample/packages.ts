import type { Package } from "@/types";

/**
 * SAMPLE DATA ONLY. Tier prices are made up for development.
 * Replaced by the Supabase `packages` table later.
 */
export const samplePackages: Package[] = [
  {
    id: "pkg_jerrycan_bulk",
    slug: "jerrycan-bulk",
    name: "Jerrycan bulk",
    contents: "25L jerrycans",
    productId: "prod_25l",
    unitsPerPackage: 1,
    unitName: { singular: "jerrycan", plural: "jerrycans" },
    minimumOrder: 5,
    tierPrices: [
      { minQuantity: 5, priceKobo: 70_000_00 },
      { minQuantity: 10, priceKobo: 67_500_00 },
    ],
    active: true,
    sortOrder: 1,
  },
  {
    id: "pkg_1l_dozen",
    slug: "1l-dozen",
    name: "1L dozen",
    contents: "12 × 1L bottles",
    productId: "prod_1l",
    unitsPerPackage: 12,
    unitName: { singular: "dozen", plural: "dozen" },
    minimumOrder: 1,
    tierPrices: [
      { minQuantity: 1, priceKobo: 38_400_00 },
      { minQuantity: 5, priceKobo: 36_600_00 },
    ],
    active: true,
    sortOrder: 2,
  },
  {
    id: "pkg_2l_dozen",
    slug: "2l-dozen",
    name: "2L dozen",
    contents: "12 × 2L bottles",
    productId: "prod_2l",
    unitsPerPackage: 12,
    unitName: { singular: "dozen", plural: "dozen" },
    minimumOrder: 1,
    tierPrices: [
      { minQuantity: 1, priceKobo: 75_600_00 },
      { minQuantity: 5, priceKobo: 72_000_00 },
    ],
    active: true,
    sortOrder: 3,
  },
  {
    id: "pkg_3l_dozen",
    slug: "3l-dozen",
    name: "3L dozen",
    contents: "12 × 3L bottles",
    productId: "prod_3l",
    unitsPerPackage: 12,
    unitName: { singular: "dozen", plural: "dozen" },
    minimumOrder: 1,
    tierPrices: [
      { minQuantity: 1, priceKobo: 111_600_00 },
      { minQuantity: 5, priceKobo: 106_800_00 },
    ],
    active: true,
    sortOrder: 4,
  },
];
