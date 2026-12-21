import { describe, it, expect } from "vitest";
import {
  ARTICLE_FALLBACK_IMAGE,
  isHtmlContent,
  resolveArticleImage,
  sanitizeArticleHtml,
  buildArticleJsonLd,
} from "~/utils/articles";
import { SITE_LOGO_URL } from "~/utils/seo";

describe("isHtmlContent", () => {
  it("detects HTML vs plain text", () => {
    expect(isHtmlContent("<p>سلام</p>")).toBe(true);
    expect(isHtmlContent("متن ساده بدون تگ")).toBe(false);
    expect(isHtmlContent("")).toBe(false);
  });
});

describe("resolveArticleImage", () => {
  it("uses local fallback for missing or failed URLs", () => {
    expect(resolveArticleImage(null)).toBe(ARTICLE_FALLBACK_IMAGE);
    expect(resolveArticleImage("  ")).toBe(ARTICLE_FALLBACK_IMAGE);
    expect(resolveArticleImage("https://bad.example/img.jpg", new Set(["https://bad.example/img.jpg"]))).toBe(ARTICLE_FALLBACK_IMAGE);
    expect(resolveArticleImage("https://ok.example/img.jpg")).toBe("https://ok.example/img.jpg");
  });
});

describe("sanitizeArticleHtml", () => {
  it("strips dangerous tags, event handlers, and javascript URLs while keeping safe markup", () => {
    const dirty = `
      <h2>عنوان</h2>
      <p onclick="alert(1)">متن <a href="javascript:alert(2)">کلیک</a></p>
      <script>alert("xss")</script>
      <iframe src="https://evil.example"></iframe>
      <style>body{display:none}</style>
      <img src="https://ok.example/pic.jpg" onerror="alert(3)" alt="عکس" />
    `;
    const clean = sanitizeArticleHtml(dirty);
    expect(clean).not.toMatch(/<script/i);
    expect(clean).not.toMatch(/<iframe/i);
    expect(clean).not.toMatch(/<style/i);
    expect(clean).not.toMatch(/onclick=/i);
    expect(clean).not.toMatch(/onerror=/i);
    expect(clean).not.toMatch(/javascript:/i);
    expect(clean).toContain("<h2>عنوان</h2>");
    expect(clean).toContain('alt="عکس"');
  });
});

describe("buildArticleJsonLd", () => {
  it("returns null when article is missing", () => {
    expect(buildArticleJsonLd(null)).toBeNull();
    expect(buildArticleJsonLd(undefined)).toBeNull();
  });

  it("builds valid schema.org Article JSON-LD with fixed logo URL", () => {
    const ld = buildArticleJsonLd({
      title: "راهنمای چیدمان",
      excerpt: "نکات کاربردی",
      image_url: null,
      created_at: "2026-12-01T10:00:00Z",
      slug: "راهنمای-چیدمان",
    });
    expect(ld).not.toBeNull();
    expect(ld?.publisher.logo.url).toBe(SITE_LOGO_URL);
    expect(ld?.image[0]).toBe(`https://mazzinshop.ir${ARTICLE_FALLBACK_IMAGE}`);
    expect(ld?.mainEntityOfPage["@id"]).toContain(encodeURIComponent("راهنمای-چیدمان"));
  });
});
