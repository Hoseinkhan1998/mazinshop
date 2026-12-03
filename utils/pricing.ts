// Single source of truth for price / discount maths. Pure functions, no Nuxt imports.

export interface PricedVariant {
  price: number | string;
  discounted_price?: number | string | null;
  discount_percent?: number | string | null;
}

const toNum = (v: unknown): number => (v === null || v === undefined || v === "" ? NaN : Number(v));

/** discounted_price when it is a number, > 0 and <= price; otherwise the regular price. */
export function getEffectivePrice(variant: PricedVariant): number {
  const price = toNum(variant.price);
  const dp = toNum(variant.discounted_price);
  if (Number.isFinite(dp) && dp > 0 && Number.isFinite(price) && dp <= price) return dp;
  return Number.isFinite(price) ? price : 0;
}

/** True only when the effective price is strictly lower than the regular price. */
export function hasDiscount(variant: PricedVariant): boolean {
  const price = toNum(variant.price);
  return Number.isFinite(price) && getEffectivePrice(variant) < price;
}

/** Whole-number percent (0-100). Uses the stored percent when valid, otherwise derives it from the prices. */
export function getDiscountPercent(variant: PricedVariant): number {
  if (!hasDiscount(variant)) return 0;
  const stored = toNum(variant.discount_percent);
  if (Number.isFinite(stored) && stored > 0 && stored <= 100) return Math.round(stored);
  const price = toNum(variant.price);
  return Math.max(0, Math.min(100, Math.round((1 - getEffectivePrice(variant) / price) * 100)));
}

// ---------- Product-level (card) helpers ----------

export interface CardVariant extends PricedVariant {
  stock_quantity?: number | string | null;
}

export interface CardPrice {
  /** effective (payable) price of the representative variant */
  price: number;
  /** regular price of the representative variant */
  originalPrice: number;
  percent: number;
  isDiscounted: boolean;
  /** true when no variant of the product is in stock */
  outOfStock: boolean;
}

const inStock = (v: CardVariant) => Number(v.stock_quantity ?? 0) > 0;

/**
 * Price shown on product cards: the lowest effective price among in-stock variants
 * (ties: the bigger discount wins). When nothing is in stock the same rule is applied
 * to all variants and `outOfStock` is true. Returns null for a product without priced variants.
 */
export function getCardPrice(variants: CardVariant[] | null | undefined): CardPrice | null {
  const valid = (variants || []).filter((v) => Number.isFinite(toNum(v.price)) && toNum(v.price) > 0);
  if (!valid.length) return null;
  const stocked = valid.filter(inStock);
  const pool = stocked.length ? stocked : valid;
  let best = pool[0];
  for (const v of pool.slice(1)) {
    const d = getEffectivePrice(v) - getEffectivePrice(best);
    if (d < 0 || (d === 0 && getDiscountPercent(v) > getDiscountPercent(best))) best = v;
  }
  return {
    price: getEffectivePrice(best),
    originalPrice: Number(best.price),
    percent: getDiscountPercent(best),
    isDiscounted: hasDiscount(best),
    outOfStock: stocked.length === 0,
  };
}

/** Lowest effective price across all variants (used for price sorting); Infinity if none. */
export function getMinEffectivePrice(variants: PricedVariant[] | null | undefined): number {
  const prices = (variants || []).map(getEffectivePrice).filter((p) => p > 0);
  return prices.length ? Math.min(...prices) : Number.POSITIVE_INFINITY;
}

/** True when at least one variant's effective price is within [min, max] (null = unbounded). */
export function variantsInPriceRange(variants: PricedVariant[] | null | undefined, min: number | null, max: number | null): boolean {
  const lo = min ?? 0;
  const hi = max ?? Number.POSITIVE_INFINITY;
  return (variants || []).some((v) => {
    const p = getEffectivePrice(v);
    return p > 0 && p >= lo && p <= hi;
  });
}
