import type { Package } from "@/types";

/** Stock status is worked out from product stock, so it is not stored here. */
type SamplePackage = Omit<Package, "inStock">;

/**
 * Wholesale deals (unbranded) from the Nest Food price list (Dec 2026).
 * The price list has one price per size, so each package has a single tier;
 * the owners can add cheaper tiers for bigger orders later.
 * Replaced by the Supabase `packages` table later.
 */
export const samplePackages: SamplePackage[] = [
  {
    id: "pkg_1l_dozen",
    slug: "1l-dozen",
    name: "1L dozen",
    contents: "12 × 1L bottles",
    productId: "prod_1l",
    unitsPerPackage: 12,
    unitName: { singular: "dozen", plural: "dozen" },
    minimumOrder: 3,
    tierPrices: [
      { minQuantity: 3, priceKobo: 31_800_00 },
    ],
    active: true,
    sortOrder: 1,
  },
  {
    id: "pkg_2l_dozen",
    slug: "2l-dozen",
    name: "2L dozen",
    contents: "12 × 2L bottles",
    productId: "prod_2l",
    unitsPerPackage: 12,
    unitName: { singular: "dozen", plural: "dozen" },
    minimumOrder: 3,
    tierPrices: [
      { minQuantity: 3, priceKobo: 63_000_00 },
    ],
    active: true,
    sortOrder: 2,
  },
  {
    id: "pkg_3l_dozen",
    slug: "3l-dozen",
    name: "3L dozen",
    contents: "12 × 3L bottles",
    productId: "prod_3l",
    unitsPerPackage: 12,
    unitName: { singular: "dozen", plural: "dozen" },
    minimumOrder: 2,
    tierPrices: [
      { minQuantity: 2, priceKobo: 92_400_00 },
    ],
    active: true,
    sortOrder: 3,
  },
  {
    id: "pkg_4l_dozen",
    slug: "4l-dozen",
    name: "4L bottle dozen",
    contents: "12 × 4L bottles",
    productId: "prod_4l",
    unitsPerPackage: 12,
    unitName: { singular: "dozen", plural: "dozen" },
    minimumOrder: 2,
    tierPrices: [
      { minQuantity: 2, priceKobo: 121_200_00 },
    ],
    active: true,
    sortOrder: 4,
  },
  {
    id: "pkg_4l_keg_dozen",
    slug: "4l-keg-dozen",
    name: "4L keg dozen",
    contents: "12 × 4L kegs",
    productId: "prod_4l_keg",
    unitsPerPackage: 12,
    unitName: { singular: "dozen", plural: "dozen" },
    minimumOrder: 2,
    tierPrices: [
      { minQuantity: 2, priceKobo: 139_200_00 },
    ],
    active: true,
    sortOrder: 5,
  },
  {
    id: "pkg_5l_dozen",
    slug: "5l-dozen",
    name: "5L bottle dozen",
    contents: "12 × 5L bottles",
    productId: "prod_5l",
    unitsPerPackage: 12,
    unitName: { singular: "dozen", plural: "dozen" },
    minimumOrder: 1,
    tierPrices: [
      { minQuantity: 1, priceKobo: 148_800_00 },
    ],
    active: true,
    sortOrder: 6,
  },
  {
    id: "pkg_5l_keg_dozen",
    slug: "5l-keg-dozen",
    name: "5L keg dozen",
    contents: "12 × 5L kegs",
    productId: "prod_5l_keg",
    unitsPerPackage: 12,
    unitName: { singular: "dozen", plural: "dozen" },
    minimumOrder: 1,
    tierPrices: [
      { minQuantity: 1, priceKobo: 148_800_00 },
    ],
    active: true,
    sortOrder: 7,
  },
  {
    id: "pkg_jerrycan_bulk",
    slug: "25l-with-keg",
    name: "25L with our keg",
    contents: "25L of oil in our keg",
    productId: "prod_25l",
    unitsPerPackage: 1,
    unitName: { singular: "keg", plural: "kegs" },
    minimumOrder: 5,
    tierPrices: [
      { minQuantity: 5, priceKobo: 52_500_00 },
    ],
    active: true,
    sortOrder: 8,
  },
  {
    id: "pkg_25l_refill",
    slug: "25l-own-keg",
    name: "25L into your own keg",
    contents: "25L of oil, filled into your keg",
    productId: "prod_25l_refill",
    unitsPerPackage: 1,
    unitName: { singular: "keg", plural: "kegs" },
    minimumOrder: 5,
    tierPrices: [
      { minQuantity: 5, priceKobo: 47_500_00 },
    ],
    active: true,
    sortOrder: 9,
  },
];
