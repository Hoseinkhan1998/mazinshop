// Pure Technical SEO & Schema.org JSON-LD helpers.
// Zero Nuxt runtime imports so every function is unit-testable.

export const SITE_URL = "https://mazzinshop.ir";
export const DEFAULT_OG_IMAGE = `${SITE_URL}/images/hero-default.jpg`;
export const SITE_LOGO_URL = `${SITE_URL}/images/logo.png`;

export function escapeXml(value: string): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export function buildCanonicalUrl(path: string, baseUrl: string = SITE_URL): string {
  const cleanBase = baseUrl.replace(/\/+$/, "");
  const withoutQueryOrHash = String(path ?? "").split("?")[0]?.split("#")[0] ?? "";
  const withLeadingSlash = withoutQueryOrHash.startsWith("/") ? withoutQueryOrHash : `/${withoutQueryOrHash}`;
  const normalized = withLeadingSlash.length > 1 ? withLeadingSlash.replace(/\/+$/, "") : "/";
  return `${cleanBase}${normalized}`;
}

export function resolveAbsoluteImageUrl(url?: string | null, fallback: string = DEFAULT_OG_IMAGE): string {
  const trimmed = typeof url === "string" ? url.trim() : "";
  if (!trimmed) return fallback;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (trimmed.startsWith("//")) return `https:${trimmed}`;
  const withLeadingSlash = trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
  return `${SITE_URL}${withLeadingSlash}`;
}

export interface OrganizationJsonLdInput {
  siteName: string;
  url?: string;
  logoUrl?: string;
  email?: string;
  telephone?: string;
}

export function buildOrganizationJsonLd(
  siteNameOrInput: string | OrganizationJsonLdInput,
  url: string = SITE_URL,
  logoUrl: string = SITE_LOGO_URL,
) {
  const opts: OrganizationJsonLdInput =
    typeof siteNameOrInput === "string"
      ? { siteName: siteNameOrInput, url, logoUrl }
      : siteNameOrInput;

  const baseUrl = (opts.url || SITE_URL).replace(/\/+$/, "");
  const data: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: opts.siteName,
    url: baseUrl,
    logo: resolveAbsoluteImageUrl(opts.logoUrl, SITE_LOGO_URL),
  };

  if (opts.email && opts.email.trim()) {
    data.email = opts.email.trim();
  }
  if (opts.telephone && opts.telephone.trim()) {
    data.telephone = opts.telephone.trim();
  }

  return data;
}

export function buildWebSiteJsonLd(siteName: string = "مزین شاپ", url: string = SITE_URL) {
  const baseUrl = url.replace(/\/+$/, "");
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: siteName,
    url: baseUrl,
    potentialAction: {
      "@type": "SearchAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: `${baseUrl}/products?search={search_term_string}`,
      },
      "query-input": "required name=search_term_string",
    },
  };
}

export interface ProductJsonLdInput {
  title: string;
  description?: string | null;
  image?: string | null;
  url: string;
  priceToman: number;
  inStock: boolean;
  sku?: string | null;
}

export function buildProductJsonLd(input: ProductJsonLdInput) {
  const data: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: input.title,
    description: (input.description || "").trim() || input.title,
    image: [resolveAbsoluteImageUrl(input.image, DEFAULT_OG_IMAGE)],
    url: input.url,
  };

  if (input.sku && String(input.sku).trim()) {
    data.sku = String(input.sku).trim();
  }

  const priceToman = Number(input.priceToman);
  if (Number.isFinite(priceToman) && priceToman > 0) {
    // Schema.org requires ISO 4217 currency codes; Iranian Toman is converted to Rial (IRR = Toman * 10).
    data.offers = {
      "@type": "Offer",
      url: input.url,
      priceCurrency: "IRR",
      price: Math.round(priceToman * 10),
      availability: input.inStock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
    };
  }

  return data;
}

export function buildBreadcrumbJsonLd(items: Array<{ name: string; url: string }>) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: item.url,
    })),
  };
}

export interface SitemapEntry {
  loc: string;
  lastmod?: string;
  changefreq?: string;
  priority?: string;
}

export function buildSitemapXml(entries: SitemapEntry[]): string {
  const rows = entries
    .map((entry) => {
      const parts = [`    <loc>${escapeXml(entry.loc)}</loc>`];
      if (entry.lastmod) parts.push(`    <lastmod>${escapeXml(entry.lastmod)}</lastmod>`);
      if (entry.changefreq) parts.push(`    <changefreq>${escapeXml(entry.changefreq)}</changefreq>`);
      if (entry.priority) parts.push(`    <priority>${escapeXml(entry.priority)}</priority>`);
      return `  <url>\n${parts.join("\n")}\n  </url>`;
    })
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${rows}\n</urlset>\n`;
}
