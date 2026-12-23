import { formatNumber } from "./format";
import { getCardPrice, type CardVariant } from "./pricing";

export type ListingSort = "newest" | "priceAsc" | "priceDesc";
export type AttributeFilters = Record<string, string[]>;

export interface ListingRefinements {
  sort: ListingSort;
  minPrice?: number;
  maxPrice?: number;
  filters: AttributeFilters;
  discounted?: boolean;
}

export interface ListingState extends ListingRefinements {
  type?: number;
  search: string;
  discounted: boolean;
}

export interface ListingDraft {
  sort: ListingSort;
  min: string;
  max: string;
  filters: AttributeFilters;
  discounted: boolean;
}

export interface PriceBounds {
  min: number;
  max: number;
  valid: boolean;
}

export function formatPriceInput(raw: string): string {
  const asciiDigits = String(raw ?? "")
    .replace(/[۰-۹]/g, (digit) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit)))
    .replace(/[^\d]/g, "")
    .slice(0, 12);
  if (!asciiDigits) return "";
  const amount = Number(asciiDigits);
  return Number.isSafeInteger(amount) ? formatNumber(amount) : "";
}

export function listingDraft(state: ListingRefinements): ListingDraft {
  return {
    sort: state.sort,
    filters: state.filters,
    min: state.minPrice === undefined ? "" : formatNumber(state.minPrice),
    max: state.maxPrice === undefined ? "" : formatNumber(state.maxPrice),
    discounted: Boolean(state.discounted),
  };
}

export function emptyRefinements(): ListingRefinements {
  return { sort: "newest", minPrice: undefined, maxPrice: undefined, filters: {} };
}

export function supportsAttributes(state: Pick<ListingState, "type" | "search">) {
  return state.type !== undefined && !state.search;
}

// Undefined means blank; null means invalid. Keep zero distinct from both.
export function parsePrice(text: string): number | undefined | null {
  const value = text.trim()
    .replace(/[۰-۹]/g, digit => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit)))
    .replace(/[٠-٩]/g, digit => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit)));
  if (!value) return undefined;
  if (!/^(?:\d+|\d{1,3}(?:[٬,]\d{3})+)$/.test(value)) return null;
  const amount = Number(value.replace(/[٬,]/g, ""));
  return Number.isSafeInteger(amount) ? amount : null;
}

export function validatePriceRange(minText: string, maxText: string) {
  const minPrice = parsePrice(minText);
  const maxPrice = parsePrice(maxText);
  if (minPrice === null || maxPrice === null) {
    return { error: "قیمت را به‌صورت عدد صحیح و بدون علامت وارد کنید." };
  }
  if (minPrice !== undefined && maxPrice !== undefined && minPrice > maxPrice) {
    return { error: "حداقل قیمت باید کمتر از حداکثر یا برابر با آن باشد." };
  }
  return { minPrice, maxPrice };
}

function scalar(value: unknown) {
  return typeof value === "string" ? value : "";
}

function normalizeFilters(value: unknown): AttributeFilters {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  return Object.fromEntries(
    Object.entries(value).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0).flatMap(([name, options]) => {
      if (!name.trim() || !Array.isArray(options) || !options.every(option => typeof option === "string")) return [];
      const values = [...new Set(options.filter(option => option.trim()))].sort();
      return values.length ? [[name, values]] : [];
    }),
  );
}

function parseFilters(value: unknown): AttributeFilters {
  try {
    return normalizeFilters(JSON.parse(scalar(value)));
  } catch {
    return {};
  }
}

export function parseListingQuery(query: Record<string, unknown>): ListingState {
  const typeValue = scalar(query.type);
  const type = /^\d+$/.test(typeValue) && Number.isSafeInteger(Number(typeValue)) && Number(typeValue) > 0
    ? Number(typeValue)
    : undefined;
  const search = scalar(query.search).trim();
  const sort = query.sort === "priceAsc" || query.sort === "priceDesc" ? query.sort : "newest";
  let minPrice = parsePrice(scalar(query.minPrice)) ?? undefined;
  let maxPrice = parsePrice(scalar(query.maxPrice)) ?? undefined;
  if (minPrice !== undefined && maxPrice !== undefined && minPrice > maxPrice) {
    minPrice = undefined;
    maxPrice = undefined;
  }
  return {
    type, search, sort, minPrice, maxPrice,
    discounted: query.discounted === "1",
    filters: supportsAttributes({ type, search }) ? parseFilters(query.filters) : {},
  };
}

export function listingQuery(state: ListingState): Record<string, string> {
  const query: Record<string, string> = {};
  if (state.type !== undefined) query.type = String(state.type);
  if (state.search) query.search = state.search;
  if (state.discounted) query.discounted = "1";
  if (state.sort !== "newest") query.sort = state.sort;
  if (state.minPrice !== undefined) query.minPrice = String(state.minPrice);
  if (state.maxPrice !== undefined) query.maxPrice = String(state.maxPrice);
  const filters = supportsAttributes(state) ? normalizeFilters(state.filters) : {};
  if (Object.keys(filters).length) query.filters = JSON.stringify(filters);
  return query;
}

export function listingStatsQuery(state: ListingState) {
  // The stats API does not apply the discount scope.
  return state.discounted ? null : listingQuery({ ...state, ...emptyRefinements(), filters: state.filters });
}

export function changeListingCategory(state: ListingState, type?: number): ListingState {
  return { ...state, type, filters: type === state.type ? state.filters : {} };
}

export function setAttributeFilter(filters: AttributeFilters, name: string, value: string, checked: boolean): AttributeFilters {
  const previous = Object.hasOwn(filters, name) ? filters[name] : [];
  const next = { ...filters, [name]: checked ? [...new Set([...previous, value])] : previous.filter(option => option !== value) };
  if (!next[name].length) delete next[name];
  return next;
}

export function computeSliderStep(min: number, max: number): number {
  const span = max - min;
  if (!Number.isFinite(span) || span <= 0 || span < 1000) return 1;
  if (span >= 5_000_000) return 50_000;
  if (span >= 500_000) return 10_000;
  if (span >= 100_000) return 5_000;
  return 1_000;
}

export function clampSliderRange(
  minVal: number,
  maxVal: number,
  boundMin: number,
  boundMax: number,
): [number, number] {
  const lo = Number.isFinite(boundMin) ? boundMin : 0;
  const hi = Number.isFinite(boundMax) ? Math.max(lo, boundMax) : lo;
  const clamp = (n: number, fallback: number) =>
    Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : fallback;
  const a = clamp(minVal, lo);
  const b = clamp(maxVal, hi);
  return a <= b ? [a, b] : [b, a];
}

export function resolvePriceBounds(
  stats: { min: number; max: number } | null | undefined,
  products?: Array<{ product_variants?: CardVariant[] | null }> | null,
): PriceBounds {
  if (
    stats &&
    Number.isFinite(stats.min) &&
    Number.isFinite(stats.max) &&
    stats.min >= 0 &&
    stats.max > stats.min
  ) {
    return {
      min: Math.floor(stats.min),
      max: Math.ceil(stats.max),
      valid: true,
    };
  }

  if (Array.isArray(products) && products.length > 0) {
    const prices: number[] = [];
    for (const product of products) {
      const cardPrice = getCardPrice(product?.product_variants);
      if (cardPrice && Number.isFinite(cardPrice.price) && cardPrice.price > 0) {
        prices.push(cardPrice.price);
      }
    }
    if (prices.length > 0) {
      const min = Math.floor(Math.min(...prices));
      const max = Math.ceil(Math.max(...prices));
      if (min >= 0 && max > min) {
        return { min, max, valid: true };
      }
    }
  }

  return { min: 0, max: 0, valid: false };
}
