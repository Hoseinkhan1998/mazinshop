import { describe, it, expect } from "vitest";
import {
  HERO_DEFAULT_IMAGE,
  TYPE_DEFAULT_IMAGE,
  resolveSafeImage,
  resolveHeroSlides,
  getDiscountLowStockText,
  mapDiscountItemToProductCard,
  pickSpotlightProduct,
  getCategoryProductCounts,
  type HomeTypeItem,
} from "~/utils/homePage";
import { getCardPrice } from "~/utils/pricing";

const sampleTypes: HomeTypeItem[] = [
  { id: 1, typename: "گلدان", show_on_home: false, hero_title: "گلدان‌های خاص", hero_image_url: "https://example.com/vase.jpg" },
  { id: 2, typename: "شمع", show_on_home: true, hero_title: "شمع و جاشمعی", hero_subtitle: "نور گرم برای خانه", hero_image_url: "https://example.com/candle.jpg" },
  { id: 3, typename: "آینه", show_on_home: true, hero_title: "آینه دیواری", hero_image_url: null },
];

describe("resolveSafeImage", () => {
  it("returns fallback for empty, null, or failed URLs", () => {
    expect(resolveSafeImage("", TYPE_DEFAULT_IMAGE)).toBe(TYPE_DEFAULT_IMAGE);
    expect(resolveSafeImage(null, HERO_DEFAULT_IMAGE)).toBe(HERO_DEFAULT_IMAGE);
    expect(resolveSafeImage("   ", TYPE_DEFAULT_IMAGE)).toBe(TYPE_DEFAULT_IMAGE);
    expect(resolveSafeImage("https://bad.example/a.jpg", TYPE_DEFAULT_IMAGE, new Set(["https://bad.example/a.jpg"]))).toBe(TYPE_DEFAULT_IMAGE);
    expect(resolveSafeImage("https://ok.example/a.jpg", TYPE_DEFAULT_IMAGE)).toBe("https://ok.example/a.jpg");
  });
});

describe("resolveHeroSlides", () => {
  it("prefers show_on_home types that have products", () => {
    const slides = resolveHeroSlides(sampleTypes, [{ type_id: 1 }, { type_id: 2 }]);
    expect(slides).toHaveLength(1);
    expect(slides[0].id).toBe(2);
    expect(slides[0].title).toBe("شمع و جاشمعی");
    expect(slides[0].subtitle).toBe("نور گرم برای خانه");
    expect(slides[0].ctaTo).toBe("/products?type=2");
    expect(slides[0].image).toBe("https://example.com/candle.jpg");
  });

  it("falls back to first type with products when no featured type has products", () => {
    const slides = resolveHeroSlides(sampleTypes, [{ type_id: 1 }]);
    expect(slides).toHaveLength(1);
    expect(slides[0].id).toBe(1);
    expect(slides[0].title).toBe("گلدان‌های خاص");
    expect(slides[0].ctaTo).toBe("/products?type=1");
  });

  it("returns default hero slide when there are no types or products", () => {
    const slides = resolveHeroSlides([], []);
    expect(slides).toHaveLength(1);
    expect(slides[0].id).toBeNull();
    expect(slides[0].image).toBe(HERO_DEFAULT_IMAGE);
    expect(slides[0].ctaTo).toBe("/products");
  });

  it("replaces broken hero images with HERO_DEFAULT_IMAGE", () => {
    const slides = resolveHeroSlides(sampleTypes, [{ type_id: 2 }], new Set(["https://example.com/candle.jpg"]));
    expect(slides[0].image).toBe(HERO_DEFAULT_IMAGE);
  });
});

describe("mapDiscountItemToProductCard & getCardPrice parity", () => {
  it("preserves effective price, original price, percent, and low stock text", () => {
    const card = mapDiscountItemToProductCard({
      id: 74,
      variant_id: 19,
      title: "ست سه‌تایی گلدان مات کرم",
      image: "https://example.com/p74.jpg",
      oldPrice: 1_650_000,
      newPrice: 1_390_000,
      discountPercent: 16,
      inventoryno: 3,
      type_id: 1,
    });

    const price = getCardPrice(card.product.product_variants);
    expect(price).toEqual({
      price: 1_390_000,
      originalPrice: 1_650_000,
      percent: 16,
      isDiscounted: true,
      outOfStock: false,
    });
    expect(card.lowStockText).toBe("تنها ۳ عدد باقی مانده");
    expect(card.product.image_urls).toEqual(["https://example.com/p74.jpg"]);
  });

  it("marks zero-stock items as out of stock with no lowStockText", () => {
    const card = mapDiscountItemToProductCard({
      id: 71,
      variant_id: 11,
      title: "کالای ناموجود",
      image: "",
      oldPrice: 500_000,
      newPrice: 400_000,
      discountPercent: 20,
      inventoryno: 0,
    });

    const price = getCardPrice(card.product.product_variants);
    expect(price?.outOfStock).toBe(true);
    expect(card.lowStockText).toBeUndefined();
    expect(card.product.image_urls).toEqual([TYPE_DEFAULT_IMAGE]);
  });

  it("returns undefined lowStockText when stock >= 6", () => {
    expect(getDiscountLowStockText(6)).toBeUndefined();
    expect(getDiscountLowStockText(10)).toBeUndefined();
    expect(getDiscountLowStockText(0)).toBeUndefined();
    expect(getDiscountLowStockText(5)).toBe("تنها ۵ عدد باقی مانده");
  });
});

describe("pickSpotlightProduct & getCategoryProductCounts", () => {
  it("picks the first in-stock discounted item and ignores out-of-stock items", () => {
    expect(pickSpotlightProduct([])).toBeNull();
    expect(
      pickSpotlightProduct([
        { id: 1, variant_id: 1, title: "ناموجود", oldPrice: 100, newPrice: 80, discountPercent: 20, inventoryno: 0 },
        { id: 2, variant_id: 2, title: "ویژه", oldPrice: 200, newPrice: 150, discountPercent: 25, inventoryno: 4 },
      ])?.id,
    ).toBe(2);
  });

  it("counts products per category id safely", () => {
    expect(getCategoryProductCounts([{ type_id: 1 }, { type_id: 2 }, { type_id: 1 }, { type_id: null }])).toEqual({
      1: 2,
      2: 1,
    });
  });
});
