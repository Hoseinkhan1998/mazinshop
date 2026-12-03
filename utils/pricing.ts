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
