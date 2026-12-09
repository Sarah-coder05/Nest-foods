/**
 * The only way pages get data. Today these read sample data in ./sample;
 * later they will query Supabase with the same signatures.
 */
export { getProducts, getBestSellers, getProductBySlug } from "./products";
export { getPackages, getPackageBySlug } from "./packages";
export { getSiteSettings } from "./site";
