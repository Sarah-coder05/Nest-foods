/**
 * Price rules for carts and sales. The ONE place these rules live:
 * the storefront cart, the shop sale screen and (later) the server at
 * checkout all call these functions.
 *
 * Pure functions with no imports except types, so they run on the server,
 * in the browser and in tests. All money is integer kobo.
 */
import type { Kobo, Package, Product } from "@/types";

export type CartLineKind = "product" | "package";

/** What the customer chose. Prices are never stored here; they are worked out. */
export interface CartLine {
  kind: CartLineKind;
  id: string;
  quantity: number;
}

export interface Catalog {
  products: Product[];
  packages: Package[];
}

/** A discount that has already been checked as valid. */
export type AppliedDiscount =
  | { code: string; type: "percent"; percent: number }
  | { code: string; type: "fixed"; amountKobo: Kobo };

export interface PricedLine extends CartLine {
  name: string;
  unitPriceKobo: Kobo;
  lineTotalKobo: Kobo;
  /** Problem that blocks checkout for this line, shown under it. */
  problem: string | null;
}

export interface PricedCart {
  lines: PricedLine[];
  /** Number of different items, as shown on the cart icon. */
  itemCount: number;
  subtotalKobo: Kobo;
  discount: AppliedDiscount | null;
  discountKobo: Kobo;
  totalKobo: Kobo;
  canCheckout: boolean;
}

/** Price per package for a quantity: the highest tier the quantity reaches. */
export function packageUnitPrice(pkg: Package, quantity: number): Kobo {
  const tiers = [...pkg.tierPrices].sort((a, b) => a.minQuantity - b.minQuantity);
  if (tiers.length === 0) return 0;
  let price = tiers[0].priceKobo;
  for (const tier of tiers) {
    if (quantity >= tier.minQuantity) price = tier.priceKobo;
  }
  return price;
}

/** How many more packages are needed to reach the minimum order (0 when fine). */
export function minimumShortfall(pkg: Package, quantity: number): number {
  return Math.max(0, pkg.minimumOrder - quantity);
}

/** For example "Minimum order is 5 jerrycans. Add 2 more to check out." */
export function minimumOrderMessage(pkg: Package, quantity: number): string | null {
  const short = minimumShortfall(pkg, quantity);
  if (short === 0) return null;
  const unit = pkg.minimumOrder === 1 ? pkg.unitName.singular : pkg.unitName.plural;
  return `Minimum order is ${pkg.minimumOrder} ${unit}. Add ${short} more to check out.`;
}

export function discountAmount(discount: AppliedDiscount | null, subtotal: Kobo): Kobo {
  if (!discount || subtotal <= 0) return 0;
  const amount =
    discount.type === "percent"
      ? Math.round((subtotal * discount.percent) / 100)
      : discount.amountKobo;
  return Math.min(Math.max(0, amount), subtotal);
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** True for an id in the database's format (a UUID). */
export function isId(value: unknown): value is string {
  return typeof value === "string" && UUID.test(value);
}

/**
 * Lines sent from a browser, cleaned: only known kinds, real ids and whole
 * positive quantities. Prices are never taken from the browser.
 */
export function cleanLines(input: unknown): CartLine[] {
  if (!Array.isArray(input)) return [];
  return input
    .filter(
      (l): l is CartLine =>
        !!l &&
        (l.kind === "product" || l.kind === "package") &&
        isId(l.id) &&
        isValidQuantity(l.quantity),
    )
    .map((l) => ({ kind: l.kind, id: l.id, quantity: l.quantity }));
}

/** Only whole, positive quantities count. */
export function isValidQuantity(quantity: unknown): quantity is number {
  return typeof quantity === "number" && Number.isInteger(quantity) && quantity > 0;
}

/**
 * Price a cart. Lines for items that no longer exist, or with invalid
 * quantities, are dropped. Retail sizes use the retail price; packages use
 * their tier price. Out-of-stock items and packages below their minimum
 * block checkout.
 */
export function priceCart(
  lines: CartLine[],
  catalog: Catalog,
  discount: AppliedDiscount | null = null,
): PricedCart {
  const priced: PricedLine[] = [];

  for (const line of lines) {
    if (!isValidQuantity(line.quantity)) continue;

    if (line.kind === "product") {
      const product = catalog.products.find((p) => p.id === line.id);
      if (!product) continue;
      priced.push({
        ...line,
        name: product.name,
        unitPriceKobo: product.retailPriceKobo,
        lineTotalKobo: product.retailPriceKobo * line.quantity,
        problem: product.inStock ? null : "Out of stock. Remove it to check out.",
      });
    } else {
      const pkg = catalog.packages.find((p) => p.id === line.id);
      if (!pkg) continue;
      const unit = packageUnitPrice(pkg, line.quantity);
      priced.push({
        ...line,
        name: pkg.name,
        unitPriceKobo: unit,
        lineTotalKobo: unit * line.quantity,
        problem: pkg.inStock
          ? minimumOrderMessage(pkg, line.quantity)
          : "Out of stock. Remove it to check out.",
      });
    }
  }

  const subtotalKobo = priced.reduce((sum, l) => sum + l.lineTotalKobo, 0);
  const discountKobo = discountAmount(discount, subtotalKobo);

  return {
    lines: priced,
    itemCount: priced.length,
    subtotalKobo,
    discount: discountKobo > 0 ? discount : null,
    discountKobo,
    totalKobo: subtotalKobo - discountKobo,
    canCheckout: priced.length > 0 && priced.every((l) => l.problem === null),
  };
}

/** Add to a cart: increases the quantity if the item is already there. */
export function addLine(lines: CartLine[], kind: CartLineKind, id: string, quantity = 1): CartLine[] {
  const existing = lines.find((l) => l.kind === kind && l.id === id);
  if (existing) {
    return lines.map((l) => (l === existing ? { ...l, quantity: l.quantity + quantity } : l));
  }
  return [...lines, { kind, id, quantity }];
}

/** Set a quantity; 0 or less removes the line. */
export function setLineQuantity(lines: CartLine[], kind: CartLineKind, id: string, quantity: number): CartLine[] {
  if (quantity <= 0) return lines.filter((l) => !(l.kind === kind && l.id === id));
  return lines.map((l) => (l.kind === kind && l.id === id ? { ...l, quantity } : l));
}
