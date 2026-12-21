import { describe, it, expect } from "vitest";
import {
  DEFAULT_OG_IMAGE,
  SITE_URL,
  buildBreadcrumbJsonLd,
  buildCanonicalUrl,
  buildProductJsonLd,
  buildSitemapXml,
  escapeXml,
  resolveAbsoluteImageUrl,
} from "~/utils/seo";

describe("seo helpers", () => {
  describe("buildCanonicalUrl", () => {
    it("strips query/hash, ensures leading slash, and trims trailing slash except root", () => {
      expect(buildCanonicalUrl("/")).toBe(`${SITE_URL}/`);
      expect(buildCanonicalUrl("/products?type=2&sort=price#top")).toBe(`${SITE_URL}/products`);
      expect(buildCanonicalUrl("products/74/")).toBe(`${SITE_URL}/products/74`);
      expect(buildCanonicalUrl("/articles/my-slug///")).toBe(`${SITE_URL}/articles/my-slug`);
    });
  });

  describe("resolveAbsoluteImageUrl", () => {
    it("handles absolute HTTPS, relative paths, and empty/null fallback", () => {
      expect(resolveAbsoluteImageUrl("https://cdn.example.com/a.jpg")).toBe("https://cdn.example.com/a.jpg");
      expect(resolveAbsoluteImageUrl("/images/promo-home.jpg")).toBe(`${SITE_URL}/images/promo-home.jpg`);
      expect(resolveAbsoluteImageUrl("images/logo.png")).toBe(`${SITE_URL}/images/logo.png`);
      expect(resolveAbsoluteImageUrl("")).toBe(DEFAULT_OG_IMAGE);
      expect(resolveAbsoluteImageUrl(null)).toBe(DEFAULT_OG_IMAGE);
      expect(resolveAbsoluteImageUrl(undefined)).toBe(DEFAULT_OG_IMAGE);
    });
  });

  describe("buildProductJsonLd", () => {
    it("converts Toman to IRR (x10) and emits InStock / OutOfStock availability", () => {
      const inStock = buildProductJsonLd({
        title: "گلدان سرامیکی",
        description: "گلدان دست‌ساز",
        image: "/images/type-default.jpg",
        url: `${SITE_URL}/products/74`,
        priceToman: 496000,
        inStock: true,
        sku: "MZ-74",
      });
      expect(inStock.offers).toEqual({
        "@type": "Offer",
        url: `${SITE_URL}/products/74`,
        priceCurrency: "IRR",
        price: 4960000,
        availability: "https://schema.org/InStock",
      });
      expect(inStock.sku).toBe("MZ-74");
      expect(inStock.image).toEqual([`${SITE_URL}/images/type-default.jpg`]);

      const outOfStock = buildProductJsonLd({
        title: "گلدان",
        url: `${SITE_URL}/products/75`,
        priceToman: 100000,
        inStock: false,
      });
      expect((outOfStock.offers as any).availability).toBe("https://schema.org/OutOfStock");
    });

    it("omits offers when price is zero or negative", () => {
      const noPrice = buildProductJsonLd({
        title: "بدون قیمت",
        url: `${SITE_URL}/products/76`,
        priceToman: 0,
        inStock: false,
      });
      expect(noPrice.offers).toBeUndefined();
    });
  });

  describe("buildBreadcrumbJsonLd", () => {
    it("emits 1-based positions", () => {
      const crumb = buildBreadcrumbJsonLd([
        { name: "خانه", url: `${SITE_URL}/` },
        { name: "محصولات", url: `${SITE_URL}/products` },
      ]);
      expect(crumb.itemListElement).toEqual([
        { "@type": "ListItem", position: 1, name: "خانه", item: `${SITE_URL}/` },
        { "@type": "ListItem", position: 2, name: "محصولات", item: `${SITE_URL}/products` },
      ]);
    });
  });

  describe("buildSitemapXml & escapeXml", () => {
    it("escapes XML special characters and outputs valid urlset markup", () => {
      expect(escapeXml(`a&b<c>"d"'e'`)).toBe("a&amp;b&lt;c&gt;&quot;d&quot;&apos;e&apos;");
      const xml = buildSitemapXml([
        { loc: `${SITE_URL}/products?a=1&b=2`, lastmod: "2026-12-21", changefreq: "daily", priority: "0.9" },
      ]);
      expect(xml).toContain('<?xml version="1.0" encoding="UTF-8"?>');
      expect(xml).toContain('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">');
      expect(xml).toContain(`<loc>${SITE_URL}/products?a=1&amp;b=2</loc>`);
      expect(xml).toContain("<lastmod>2026-12-21</lastmod>");
    });
  });
});
