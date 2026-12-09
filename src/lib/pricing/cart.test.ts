import { test } from "node:test";
import assert from "node:assert/strict";
import type { Package, Product } from "@/types";
import {
  addLine,
  discountAmount,
  minimumOrderMessage,
  packageUnitPrice,
  priceCart,
  setLineQuantity,
  type Catalog,
} from "./cart.ts";

const product = (over: Partial<Product>): Product => ({
  id: "p1",
  slug: "p1",
  name: "Pure palm oil, 1L",
  sizeLitres: 1,
  container: "bottle",
  photoUrl: null,
  retailPriceKobo: 3_500_00,
  wholesalePriceKobo: 3_200_00,
  inStock: true,
  featured: false,
  sortOrder: 1,
  ...over,
});

const jerrycans: Package = {
  id: "bulk",
  slug: "bulk",
  name: "Jerrycan bulk",
  contents: "25L jerrycans",
  productId: "p25",
  unitsPerPackage: 1,
  unitName: { singular: "jerrycan", plural: "jerrycans" },
  minimumOrder: 5,
  tierPrices: [
    { minQuantity: 10, priceKobo: 67_500_00 },
    { minQuantity: 5, priceKobo: 70_000_00 },
  ],
  inStock: true,
  active: true,
  sortOrder: 1,
};

const dozen: Package = {
  ...jerrycans,
  id: "dozen",
  name: "1L dozen",
  unitsPerPackage: 12,
  unitName: { singular: "dozen", plural: "dozen" },
  minimumOrder: 1,
  tierPrices: [{ minQuantity: 1, priceKobo: 38_400_00 }],
};

const catalog: Catalog = {
  products: [product({}), product({ id: "p5", name: "Pure palm oil, 5L", inStock: false })],
  packages: [jerrycans, dozen],
};

test("tier price: 5–9 jerrycans pay the first tier, 10+ the lower tier", () => {
  assert.equal(packageUnitPrice(jerrycans, 5), 70_000_00);
  assert.equal(packageUnitPrice(jerrycans, 9), 70_000_00);
  assert.equal(packageUnitPrice(jerrycans, 10), 67_500_00);
  assert.equal(packageUnitPrice(jerrycans, 40), 67_500_00);
});

test("below the minimum, the message says how many more to add", () => {
  assert.equal(
    minimumOrderMessage(jerrycans, 3),
    "Minimum order is 5 jerrycans. Add 2 more to check out.",
  );
  assert.equal(minimumOrderMessage(jerrycans, 5), null);
});

test("a package below its minimum blocks checkout", () => {
  const cart = priceCart([{ kind: "package", id: "bulk", quantity: 3 }], catalog);
  assert.equal(cart.canCheckout, false);
  assert.match(cart.lines[0].problem ?? "", /Add 2 more/);
});

test("reaching the minimum allows checkout and prices the line", () => {
  const cart = priceCart(
    [
      { kind: "package", id: "bulk", quantity: 10 },
      { kind: "product", id: "p1", quantity: 2 },
    ],
    catalog,
  );
  assert.equal(cart.canCheckout, true);
  assert.equal(cart.lines[0].lineTotalKobo, 10 * 67_500_00);
  assert.equal(cart.subtotalKobo, 10 * 67_500_00 + 2 * 3_500_00);
  assert.equal(cart.itemCount, 2);
});

test("an out-of-stock item blocks checkout", () => {
  const cart = priceCart([{ kind: "product", id: "p5", quantity: 1 }], catalog);
  assert.equal(cart.canCheckout, false);
  assert.match(cart.lines[0].problem ?? "", /Out of stock/);
});

test("unknown items and bad quantities are dropped", () => {
  const cart = priceCart(
    [
      { kind: "product", id: "nope", quantity: 1 },
      { kind: "product", id: "p1", quantity: 1.5 },
      { kind: "product", id: "p1", quantity: -2 },
    ],
    catalog,
  );
  assert.equal(cart.lines.length, 0);
  assert.equal(cart.canCheckout, false);
});

test("an empty cart cannot check out", () => {
  assert.equal(priceCart([], catalog).canCheckout, false);
});

test("percent discounts round to whole kobo; fixed discounts never exceed the subtotal", () => {
  assert.equal(discountAmount({ code: "X", type: "percent", percent: 10 }, 3_333), 333);
  assert.equal(discountAmount({ code: "Y", type: "fixed", amountKobo: 5_000_00 }, 3_500_00), 3_500_00);
  const cart = priceCart(
    [{ kind: "product", id: "p1", quantity: 2 }],
    catalog,
    { code: "FESTIVE", type: "percent", percent: 10 },
  );
  assert.equal(cart.discountKobo, 700_00);
  assert.equal(cart.totalKobo, 6_300_00);
});

test("adding the same item again increases its quantity; 0 removes it", () => {
  let lines = addLine([], "product", "p1");
  lines = addLine(lines, "product", "p1", 2);
  assert.deepEqual(lines, [{ kind: "product", id: "p1", quantity: 3 }]);
  lines = setLineQuantity(lines, "product", "p1", 0);
  assert.deepEqual(lines, []);
});
