import { defineEventHandler, setHeader } from "h3";
import { SITE_URL } from "~/utils/seo";

export default defineEventHandler((event) => {
  setHeader(event, "Content-Type", "text/plain; charset=utf-8");
  setHeader(event, "Cache-Control", "public, max-age=86400");

  return [
    "User-agent: *",
    "Allow: /",
    "Disallow: /admin",
    "Disallow: /editproduct",
    "Disallow: /userInfo",
    "Disallow: /information",
    "Disallow: /login",
    "Disallow: /shoppingcard",
    "Disallow: /api/",
    "",
    `Sitemap: ${SITE_URL}/sitemap.xml`,
    "",
  ].join("\n");
});
