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
