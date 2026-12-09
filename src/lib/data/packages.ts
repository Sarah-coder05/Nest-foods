import "server-only";
import type { Package } from "@/types";
import { samplePackages } from "./sample/packages";

/** All active wholesale packages, in display order. */
export async function getPackages(): Promise<Package[]> {
  return samplePackages
    .filter((p) => p.active)
    .sort((a, b) => a.sortOrder - b.sortOrder);
}

export async function getPackageBySlug(slug: string): Promise<Package | null> {
  const packages = await getPackages();
  return packages.find((p) => p.slug === slug) ?? null;
}
