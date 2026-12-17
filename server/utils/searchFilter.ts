export function parseSuggestionQuery(q: unknown, limit: unknown) {
  if ((q !== undefined && typeof q !== "string") || (limit !== undefined && typeof limit !== "string")) return null;
  const number = typeof limit === "string" && /^-?\d+$/.test(limit) ? Number(limit) : 50;
  return { q: typeof q === "string" ? q.trim() : "", limit: Math.max(1, Math.min(100, number)) };
}

// PostgREST logical filters require quoted values. Escape the Postgres regex
// first, then the quoted PostgREST value. Regex also keeps literal * intact.
export function productSearchFilter(query: string) {
  const regex = query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const value = '"' + regex.replace(/["\\]/g, "\\$&") + '"';
  return ["title", "product_code"].map((column) => column + ".imatch." + value).join(",");
}
