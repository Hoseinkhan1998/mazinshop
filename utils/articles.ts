// Pure helpers for article image fallback, HTML detection, basic HTML sanitization,
// and JSON-LD generation. No Nuxt imports so every function is unit-testable.

export const ARTICLE_FALLBACK_IMAGE = "/images/type-default.jpg";
export const SITE_LOGO_URL = "https://mazzinshop.ir/images/logo.png";

export function isHtmlContent(text: string | null | undefined): boolean {
  if (!text) return false;
  return /<\/?[a-z][\s\S]*>/i.test(text);
}

/**
 * Resolves an article cover image URL, falling back to the local placeholder
 * when missing, empty, or previously failed to load.
 */
export function resolveArticleImage(
  url: string | null | undefined,
  failedUrls?: Set<string> | null,
  fallback: string = ARTICLE_FALLBACK_IMAGE,
): string {
  const trimmed = typeof url === "string" ? url.trim() : "";
  if (!trimmed) return fallback;
  if (failedUrls && failedUrls.has(trimmed)) return fallback;
  return trimmed;
}

/**
 * Strips high-risk tags (<script>, <iframe>, <object>, <embed>, <style>),
 * inline on* event handler attributes, and javascript:/vbscript: URLs.
 * Note: for untrusted authors, full server-side sanitization (e.g. DOMPurify) is recommended.
 */
export function sanitizeArticleHtml(raw: string | null | undefined): string {
  let html = String(raw ?? "");
  if (!html) return "";

  // Remove dangerous paired tags and their contents
  html = html.replace(/<(script|iframe|object|embed|style)\b[^>]*>[\s\S]*?<\/\1>/gi, "");
  // Remove self-closing / unclosed dangerous tags
  html = html.replace(/<(script|iframe|object|embed|style)\b[^>]*\/?>/gi, "");
  // Remove inline event handler attributes (e.g., onclick="...", onload='...', onerror=foo)
  html = html.replace(/\s+on[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "");
  // Neutralize javascript: and vbscript: in href/src attributes
  html = html.replace(/(href|src)\s*=\s*(["']?)\s*(?:javascript|vbscript):[^"'\s>]*\2/gi, '$1="#"');

  return html;
}

export interface ArticleJsonLdInput {
  title: string;
  excerpt?: string | null;
  image_url?: string | null;
  created_at: string;
  slug: string;
}

export function buildArticleJsonLd(article: ArticleJsonLdInput | null | undefined) {
  if (!article) return null;
  const imageUrl = article.image_url?.trim() || `https://mazzinshop.ir${ARTICLE_FALLBACK_IMAGE}`;

  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: article.title,
    description: article.excerpt || article.title,
    image: [imageUrl],
    datePublished: article.created_at,
    author: [
      {
        "@type": "Organization",
        name: "مزین شاپ",
        url: "https://mazzinshop.ir",
      },
    ],
    publisher: {
      "@type": "Organization",
      name: "مزین شاپ",
      logo: {
        "@type": "ImageObject",
        url: SITE_LOGO_URL,
      },
    },
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": `https://mazzinshop.ir/articles/${encodeURIComponent(article.slug)}`,
    },
  };
}
