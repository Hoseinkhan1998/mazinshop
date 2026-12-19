import { describe, it, expect } from "vitest";
import {
  categorizeProductAttributes,
  pickDefaultVariant,
  resolveInitialVariantSelection,
  findMatchingVariant,
  getAttributeOptionStates,
  findClosestAvailableVariant,
  clampDetailQuantity,
  reconcileQuantityForVariant,
  getCommentAuthorLabel,
  resolveProductImageUrl,
  normalizeGalleryImages,
  PRODUCT_IMAGE_FALLBACK,
  NEUTRAL_COMMENT_AUTHOR,
  type DetailVariant,
} from "~/utils/productDetail";
import { getCardPrice } from "~/utils/pricing";

const variantsMulti: DetailVariant[] = [
  {
    id: 101,
    product_id: 1,
    price: 500_000,
    discounted_price: 400_000,
    discount_percent: 20,
    stock_quantity: 4,
    attributes: { "رنگ": "کرم", "سایز": "کوچک", "جنس": "سرامیک" },
  },
  {
    id: 102,
    product_id: 1,
    price: 600_000,
    discounted_price: null,
    discount_percent: 0,
    stock_quantity: 0,
    attributes: { "رنگ": "کرم", "سایز": "بزرگ", "جنس": "سرامیک" },
  },
  {
    id: 103,
    product_id: 1,
    price: 700_000,
    discounted_price: 350_000,
    discount_percent: 50,
    stock_quantity: 0,
    attributes: { "رنگ": "قهوه‌ای", "سایز": "کوچک", "جنس": "سرامیک" },
  },
  {
    id: 104,
    product_id: 1,
    price: 550_000,
    discounted_price: null,
    discount_percent: 0,
    stock_quantity: 7,
    attributes: { "رنگ": "قهوه‌ای", "سایز": "بزرگ", "جنس": "سرامیک" },
  },
];

const typeAttrs = [
  { id: 1, name: "رنگ" },
  { id: 2, name: "سایز" },
  { id: 3, name: "جنس" },
];

describe("categorizeProductAttributes", () => {
  it("separates fixed and variable attributes deterministically", () => {
    const result = categorizeProductAttributes(typeAttrs, variantsMulti);
    expect(result.fixed).toEqual([{ name: "جنس", value: "سرامیک" }]);
    expect(result.variable.map((a) => a.name)).toEqual(["رنگ", "سایز"]);
    expect(result.valuesByName["رنگ"]).toEqual(["کرم", "قهوه‌ای"]);
    expect(result.valuesByName["سایز"]).toEqual(["کوچک", "بزرگ"]);
  });

  it("handles absent type_attributes metadata by discovering variant keys", () => {
    const result = categorizeProductAttributes([], variantsMulti);
    expect(result.fixed).toEqual([{ name: "جنس", value: "سرامیک" }]);
    expect(result.variableNames.has("رنگ")).toBe(true);
    expect(result.variableNames.has("سایز")).toBe(true);
  });

  it("handles products with no variants", () => {
    const result = categorizeProductAttributes(typeAttrs, []);
    expect(result.fixed).toEqual([]);
    expect(result.variable).toEqual([]);
  });
});

describe("pickDefaultVariant & getCardPrice parity", () => {
  it("chooses the lowest effective price among in-stock variants, matching getCardPrice", () => {
    const picked = pickDefaultVariant(variantsMulti);
    const cardPrice = getCardPrice(variantsMulti);
    expect(picked?.id).toBe(101);
    expect(cardPrice?.price).toBe(400_000);
    expect(cardPrice?.outOfStock).toBe(false);
  });

  it("ignores out-of-stock cheaper variants when an in-stock variant exists", () => {
    const list: DetailVariant[] = [
      { id: 1, price: 200_000, stock_quantity: 0, attributes: {} },
      { id: 2, price: 300_000, stock_quantity: 5, attributes: {} },
    ];
    expect(pickDefaultVariant(list)?.id).toBe(2);
    expect(getCardPrice(list)?.price).toBe(300_000);
  });

  it("prefers higher discount percent on effective price tie", () => {
    const list: DetailVariant[] = [
      { id: 1, price: 500_000, discounted_price: 400_000, discount_percent: 20, stock_quantity: 2, attributes: {} },
      { id: 2, price: 800_000, discounted_price: 400_000, discount_percent: 50, stock_quantity: 1, attributes: {} },
    ];
    expect(pickDefaultVariant(list)?.id).toBe(2);
    expect(getCardPrice(list)?.percent).toBe(50);
  });

  it("falls back to lowest effective price across all variants when all are sold out", () => {
    const soldOut = variantsMulti.map((v) => ({ ...v, stock_quantity: 0 }));
    const picked = pickDefaultVariant(soldOut);
    const cardPrice = getCardPrice(soldOut);
    expect(picked?.id).toBe(103); // 350,000 effective price
    expect(cardPrice?.price).toBe(350_000);
    expect(cardPrice?.outOfStock).toBe(true);
  });

  it("returns null for empty variants", () => {
    expect(pickDefaultVariant([])).toBeNull();
  });
});

describe("resolveInitialVariantSelection", () => {
  it("restores existing cart variant and clamped quantity instead of overwriting with default", () => {
    const cart = [{ productId: 1, variantId: 104, quantity: 3 }];
    const res = resolveInitialVariantSelection(variantsMulti, typeAttrs, cart, 1);
    expect(res.restoredFromCart).toBe(true);
    expect(res.variant?.id).toBe(104);
    expect(res.selectedOptions).toEqual({ "رنگ": "قهوه‌ای", "سایز": "بزرگ" });
    expect(res.quantity).toBe(3);
  });

  it("clamps restored cart quantity when live stock dropped", () => {
    const cart = [{ productId: 1, variantId: 104, quantity: 99 }];
    const res = resolveInitialVariantSelection(variantsMulti, typeAttrs, cart, 1);
    expect(res.restoredFromCart).toBe(true);
    expect(res.quantity).toBe(7);
  });

  it("falls back to default variant when cart has no matching variant for this product", () => {
    const cart = [{ productId: 1, variantId: 9999, quantity: 2 }];
    const res = resolveInitialVariantSelection(variantsMulti, typeAttrs, cart, 1);
    expect(res.restoredFromCart).toBe(false);
    expect(res.variant?.id).toBe(101);
    expect(res.quantity).toBe(1);
  });

  it("handles a single variant with no attributes", () => {
    const single: DetailVariant[] = [{ id: 50, price: 250_000, stock_quantity: 3, attributes: {} }];
    const res = resolveInitialVariantSelection(single, [], [], 5);
    expect(res.variant?.id).toBe(50);
    expect(res.selectedOptions).toEqual({});
    expect(res.quantity).toBe(1);
  });
});

describe("findMatchingVariant & getAttributeOptionStates", () => {
  const { fixed, variable, valuesByName } = categorizeProductAttributes(typeAttrs, variantsMulti);

  it("returns null when selection is incomplete", () => {
    expect(findMatchingVariant(variantsMulti, { "رنگ": "کرم" }, fixed, variable)).toBeNull();
  });

  it("identifies exact matching variant when all variable options are selected", () => {
    const match = findMatchingVariant(variantsMulti, { "رنگ": "قهوه‌ای", "سایز": "بزرگ" }, fixed, variable);
    expect(match?.id).toBe(104);
  });

  it("marks selected, available, soldOut, and impossible options truthfully", () => {
    const sparse: DetailVariant[] = [
      { id: 1, price: 100, stock_quantity: 2, attributes: { "رنگ": "کرم", "سایز": "کوچک" } },
      { id: 2, price: 100, stock_quantity: 0, attributes: { "رنگ": "کرم", "سایز": "بزرگ" } },
      { id: 3, price: 100, stock_quantity: 5, attributes: { "رنگ": "مشکی", "سایز": "متوسط" } },
    ];
    const cat = categorizeProductAttributes([{ name: "رنگ" }, { name: "سایز" }], sparse);
    const states = getAttributeOptionStates(
      sparse,
      "سایز",
      cat.valuesByName["سایز"],
      { "رنگ": "کرم", "سایز": "کوچک" },
      cat.fixed,
    );
    const byVal = Object.fromEntries(states.map((s) => [s.value, s.status]));
    expect(byVal["کوچک"]).toBe("selected");
    expect(byVal["بزرگ"]).toBe("soldOut");
    expect(byVal["متوسط"]).toBe("impossible");
  });

  it("provides closest in-stock recovery variant for impossible combinations", () => {
    const recovery = findClosestAvailableVariant(variantsMulti, { "رنگ": "قهوه‌ای", "سایز": "کوچک" });
    // 103 (قهوه‌ای + کوچک) is sold out, so closest in-stock shares either قهوه‌ای (104, 550k) or کوچک (101, 400k)
    expect(recovery?.stock_quantity).toBeGreaterThan(0);
    expect(recovery?.id).toBe(101);
  });

  it("keeps valuesByName deterministic for full catalog", () => {
    expect(valuesByName["رنگ"].length).toBe(2);
  });
});

describe("quantity clamping & reconciliation", () => {
  it("clamps quantity within [1, stock]", () => {
    expect(clampDetailQuantity(0, 5)).toBe(1);
    expect(clampDetailQuantity(3, 5)).toBe(3);
    expect(clampDetailQuantity(10, 5)).toBe(5);
    expect(clampDetailQuantity(3, 0)).toBe(1);
  });

  it("reconciles quantity for a switched variant from cart lines", () => {
    const cart = [{ productId: 1, variantId: 104, quantity: 4 }];
    expect(reconcileQuantityForVariant(variantsMulti[3], cart)).toBe(4);
    expect(reconcileQuantityForVariant(variantsMulti[0], cart)).toBe(1);
    expect(reconcileQuantityForVariant(variantsMulti[1], cart)).toBe(1); // sold out
  });
});

describe("comment author label & gallery fallback", () => {
  it("returns real name or neutral fallback regardless of viewer", () => {
    expect(getCommentAuthorLabel({ user_full_name: "سارا رضایی" })).toBe("سارا رضایی");
    expect(getCommentAuthorLabel({ user_full_name: "   " })).toBe(NEUTRAL_COMMENT_AUTHOR);
    expect(getCommentAuthorLabel({ user_full_name: null })).toBe(NEUTRAL_COMMENT_AUTHOR);
    expect(getCommentAuthorLabel(undefined)).toBe(NEUTRAL_COMMENT_AUTHOR);
  });

  it("falls back to local placeholder image for empty or failed URLs", () => {
    expect(resolveProductImageUrl("")).toBe(PRODUCT_IMAGE_FALLBACK);
    expect(resolveProductImageUrl("https://bad.example/a.jpg", new Set(["https://bad.example/a.jpg"]))).toBe(
      PRODUCT_IMAGE_FALLBACK,
    );
    expect(normalizeGalleryImages([])).toEqual([PRODUCT_IMAGE_FALLBACK]);
    expect(normalizeGalleryImages(["https://ok.example/1.jpg", "https://bad.example/2.jpg"], new Set(["https://bad.example/2.jpg"]))).toEqual([
      "https://ok.example/1.jpg",
      PRODUCT_IMAGE_FALLBACK,
    ]);
  });
});
