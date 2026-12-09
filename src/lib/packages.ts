import type { Package } from "@/types";
import { formatNaira } from "./money";

/** "jerrycan" or "jerrycans", depending on the quantity. */
export function unitLabel(pkg: Package, quantity: number): string {
  return quantity === 1 ? pkg.unitName.singular : pkg.unitName.plural;
}

/** For example "Min. 5 jerrycans" or "Min. 1 dozen". */
export function minimumLabel(pkg: Package): string {
  return `Min. ${pkg.minimumOrder} ${unitLabel(pkg, pkg.minimumOrder)}`;
}

/** "each" for single items such as jerrycans, "per dozen" for packs. */
export function priceSuffix(pkg: Package): string {
  return pkg.unitsPerPackage === 1 ? "each" : `per ${pkg.unitName.singular}`;
}

/** The lowest-quantity tier price: what a customer pays at the minimum order. */
export function startingPrice(pkg: Package): number {
  return pkg.tierPrices[0]?.priceKobo ?? 0;
}

/**
 * One line per tier price, for example
 * ["5–9 jerrycans: ₦70,000 each", "10+ jerrycans: ₦67,500 each"].
 */
export function describeTiers(pkg: Package): string[] {
  const tiers = [...pkg.tierPrices].sort((a, b) => a.minQuantity - b.minQuantity);
  return tiers.map((tier, i) => {
    const next = tiers[i + 1];
    const range = next
      ? next.minQuantity - 1 === tier.minQuantity
        ? `${tier.minQuantity}`
        : `${tier.minQuantity}–${next.minQuantity - 1}`
      : `${tier.minQuantity}+`;
    return `${range} ${pkg.unitName.plural}: ${formatNaira(tier.priceKobo)} ${priceSuffix(pkg)}`;
  });
}
