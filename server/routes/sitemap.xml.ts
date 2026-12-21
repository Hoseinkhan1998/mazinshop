import { defineEventHandler, setHeader } from "h3";
import { useRuntimeConfig } from "#imports";
import { SITE_URL, buildSitemapXml, type SitemapEntry } from "~/utils/seo";

interface SitemapProductRow {
  id: number;
  created_at?: string | null;
}

interface SitemapArticleRow {
  slug: string;
  created_at?: string | null;
}

function toIsoDate(value?: string | null): string | undefined {
  if (!value) return undefined;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString().split("T")[0];
}

async function fetchJsonWithTimeout<T>(url: string, apiKey: string, timeoutMs = 4000): Promise<T | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, {
      method: "GET",
      headers: {
        apikey: apiKey,
        Authorization: `Bearer ${apiKey}`,
      },
      signal: controller.signal,
    });
    if (!response.ok) return null;
    return (await response.json()) as T;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export default defineEventHandler(async (event) => {
  setHeader(event, "Content-Type", "application/xml; charset=utf-8");
  setHeader(event, "Cache-Control", "public, max-age=3600, s-maxage=3600");

  const entries: SitemapEntry[] = [
    { loc: `${SITE_URL}/`, changefreq: "daily", priority: "1.0" },
    { loc: `${SITE_URL}/products`, changefreq: "daily", priority: "0.9" },
    { loc: `${SITE_URL}/articles`, changefreq: "weekly", priority: "0.8" },
    { loc: `${SITE_URL}/aboutus`, changefreq: "monthly", priority: "0.5" },
    { loc: `${SITE_URL}/contactus`, changefreq: "monthly", priority: "0.5" },
    { loc: `${SITE_URL}/returns`, changefreq: "monthly", priority: "0.4" },
    { loc: `${SITE_URL}/shipping`, changefreq: "monthly", priority: "0.4" },
    { loc: `${SITE_URL}/privacy`, changefreq: "monthly", priority: "0.3" },
    { loc: `${SITE_URL}/terms`, changefreq: "monthly", priority: "0.3" },
  ];

  const config = useRuntimeConfig();
  const supabaseUrl = String(config.public?.supabaseUrl || "").replace(/\/+$/, "");
  const supabaseKey = String(config.public?.supabaseKey || "");

  if (supabaseUrl && supabaseKey) {
    const [products, articles] = await Promise.all([
      fetchJsonWithTimeout<SitemapProductRow[]>(
        `${supabaseUrl}/rest/v1/products?select=id,created_at&order=id.asc`,
        supabaseKey,
      ),
      fetchJsonWithTimeout<SitemapArticleRow[]>(
        `${supabaseUrl}/rest/v1/articles?is_published=eq.true&select=slug,created_at&order=created_at.desc`,
        supabaseKey,
      ),
    ]);

    if (Array.isArray(products)) {
      for (const p of products) {
        if (p?.id != null) {
          entries.push({
            loc: `${SITE_URL}/products/${p.id}`,
            lastmod: toIsoDate(p.created_at),
            changefreq: "weekly",
            priority: "0.8",
          });
        }
      }
    }

    if (Array.isArray(articles)) {
      for (const a of articles) {
        if (a?.slug) {
          entries.push({
            loc: `${SITE_URL}/articles/${encodeURIComponent(a.slug)}`,
            lastmod: toIsoDate(a.created_at),
            changefreq: "monthly",
            priority: "0.7",
          });
        }
      }
    }
  }

  return buildSitemapXml(entries);
});
