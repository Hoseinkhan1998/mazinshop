import { describe, it, expect } from "vitest";
import { getEffectivePrice, hasDiscount, getDiscountPercent } from "../utils/pricing";

describe("pricing", () => {
  it("uses discounted_price when valid", () => {
    const v = { price: 1000, discounted_price: 800, discount_percent: 20 };
    expect(getEffectivePrice(v)).toBe(800);
    expect(hasDiscount(v)).toBe(true);
    expect(getDiscountPercent(v)).toBe(20);
  });
  it("ignores null / undefined / 0 / negative discounted_price", () => {
    for (const dp of [null, undefined, 0, -5, "", "abc"]) {
      const v = { price: 1000, discounted_price: dp as any, discount_percent: 30 };
      expect(getEffectivePrice(v)).toBe(1000);
      expect(hasDiscount(v)).toBe(false);
      expect(getDiscountPercent(v)).toBe(0);
    }
  });
  it("ignores discounted_price greater than price", () => {
    expect(getEffectivePrice({ price: 1000, discounted_price: 1200 })).toBe(1000);
  });
  it("equal discounted_price is not a discount", () => {
    const v = { price: 1000, discounted_price: 1000, discount_percent: 10 };
    expect(getEffectivePrice(v)).toBe(1000);
    expect(hasDiscount(v)).toBe(false);
  });
  it("derives percent when stored percent is missing or invalid; accepts numeric strings", () => {
    expect(getDiscountPercent({ price: "1000", discounted_price: "750" })).toBe(25);
    expect(getDiscountPercent({ price: 1000, discounted_price: 750, discount_percent: 500 })).toBe(25);
  });
});

import { getCardPrice, getMinEffectivePrice, variantsInPriceRange } from "../utils/pricing";

describe("card pricing", () => {
  const variants = [
    { price: 20000, discounted_price: null, stock_quantity: 20 },
    { price: 300000, discounted_price: 120000, discount_percent: 60, stock_quantity: 10 },
    { price: 600000, discounted_price: null, stock_quantity: 5 },
  ];
  it("picks the lowest effective price among in-stock variants", () => {
    expect(getCardPrice(variants)).toMatchObject({ price: 20000, isDiscounted: false, outOfStock: false });
  });
  it("ignores out-of-stock variants when others are available", () => {
    const v = [{ price: 1000, discounted_price: 500, stock_quantity: 0 }, { price: 2000, stock_quantity: 3 }];
    expect(getCardPrice(v)).toMatchObject({ price: 2000, outOfStock: false });
  });
  it("flags outOfStock and still prices when nothing is in stock", () => {
    expect(getCardPrice([{ price: 33000, stock_quantity: 0 }])).toMatchObject({ price: 33000, outOfStock: true });
  });
  it("prefers the bigger discount on equal effective price", () => {
    const v = [{ price: 1000, stock_quantity: 1 }, { price: 1250, discounted_price: 1000, discount_percent: 20, stock_quantity: 1 }];
    expect(getCardPrice(v)).toMatchObject({ price: 1000, isDiscounted: true, percent: 20 });
  });
  it("returns null without priced variants", () => {
    expect(getCardPrice([])).toBeNull();
    expect(getCardPrice(null)).toBeNull();
  });
  it("min effective price and range filter use the discounted price", () => {
    expect(getMinEffectivePrice([{ price: 60000, discounted_price: 42000 }])).toBe(42000);
    expect(variantsInPriceRange([{ price: 60000, discounted_price: 42000 }], null, 45000)).toBe(true);
    expect(variantsInPriceRange([{ price: 60000, discounted_price: 42000 }], 50000, 70000)).toBe(false);
  });
});
