// Pure helpers for product detail variant selection, pricing reconciliation,
// quantity clamping, gallery fallback, and neutral comment author labels.
// No Nuxt imports so every function is directly unit-testable in Vitest.

import { getDiscountPercent, getEffectivePrice, type PricedVariant } from "./pricing";

export const PRODUCT_IMAGE_FALLBACK = "/images/type-default.jpg";
export const NEUTRAL_COMMENT_AUTHOR = "کاربر مزین‌شاپ";

export interface DetailAttribute {
  id?: number;
  name: string;
}

export interface DetailVariant extends PricedVariant {
  id: number;
  product_id?: number;
  stock_quantity: number;
  attributes?: Record<string, string | number | boolean | null | undefined> | null;
}

export interface DetailCartLine {
  productId: number;
  variantId: number;
  quantity: number;
}

export interface CategorizedAttributes {
  fixed: { name: string; value: string }[];
  variable: DetailAttribute[];
  variableNames: Set<string>;
  valuesByName: Record<string, string[]>;
}

export type OptionStatus = "selected" | "available" | "soldOut" | "impossible";

export interface OptionState {
  value: string;
  status: OptionStatus;
  matchingVariantCount: number;
  inStockCount: number;
}

export interface InitialVariantResolution<V extends DetailVariant = DetailVariant> {
  selectedOptions: Record<string, string>;
  variant: V | null;
  quantity: number;
  restoredFromCart: boolean;
}

export function normalizeAttributes(
  attrs: Record<string, unknown> | null | undefined,
): Record<string, string> {
  const result: Record<string, string> = {};
  if (!attrs || typeof attrs !== "object") return result;
  for (const [k, v] of Object.entries(attrs)) {
    const key = String(k).trim();
    if (!key) continue;
    if (v === null || v === undefined || v === "") continue;
    result[key] = String(v);
  }
  return result;
}

function getStock(v: Pick<DetailVariant, "stock_quantity">): number {
  const n = Number(v?.stock_quantity ?? 0);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
}

function isPriced(v: PricedVariant): boolean {
  const p = Number(v?.price);
  return Number.isFinite(p) && p > 0;
}

/**
 * Separates attributes into fixed facts (single value across all variants that carry the key)
 * and selectable variable attributes (2+ distinct values). Preserves `typeAttributes` ordering
 * and also discovers any attribute keys present on variants even when metadata is absent.
 */
export function categorizeProductAttributes(
  typeAttributes: DetailAttribute[] | null | undefined,
  variants: DetailVariant[] | null | undefined,
): CategorizedAttributes {
  const safeAttrs = Array.isArray(typeAttributes) ? typeAttributes : [];
  const safeVariants = Array.isArray(variants) ? variants : [];

  const orderedNames: string[] = [];
  const attrByName = new Map<string, DetailAttribute>();

  for (const attr of safeAttrs) {
    const name = String(attr?.name ?? "").trim();
    if (!name || attrByName.has(name)) continue;
    orderedNames.push(name);
    attrByName.set(name, { ...attr, name });
  }

  const extraNames = new Set<string>();
  const valueSets: Record<string, Set<string>> = {};
  for (const name of orderedNames) valueSets[name] = new Set<string>();

  for (const variant of safeVariants) {
    const normalized = normalizeAttributes(variant.attributes);
    for (const [k, val] of Object.entries(normalized)) {
      if (!attrByName.has(k)) {
        extraNames.add(k);
        valueSets[k] = valueSets[k] ?? new Set<string>();
      }
      valueSets[k].add(val);
    }
  }

  for (const extra of Array.from(extraNames).sort((a, b) => a.localeCompare(b, "fa"))) {
    orderedNames.push(extra);
    attrByName.set(extra, { name: extra });
  }

  const fixed: { name: string; value: string }[] = [];
  const variable: DetailAttribute[] = [];
  const variableNames = new Set<string>();
  const valuesByName: Record<string, string[]> = {};

  for (const name of orderedNames) {
    const vals = Array.from(valueSets[name] || []);
    valuesByName[name] = vals;
    if (vals.length === 1) {
      fixed.push({ name, value: vals[0] });
    } else if (vals.length > 1) {
      variable.push(attrByName.get(name)!);
      variableNames.add(name);
    }
  }

  return { fixed, variable, variableNames, valuesByName };
}

/**
 * Picks a deterministic default variant aligned with `getCardPrice` in `utils/pricing.ts`:
 * 1. Prefer valid priced in-stock variants; if none in stock, all valid priced variants.
 * 2. Lowest effective price wins (exact match with ProductCard / HeaderSearch).
 * 3. Tie-breakers: higher discount percent, higher stock, higher variant id.
 */
export function pickDefaultVariant<V extends DetailVariant>(variants: V[] | null | undefined): V | null {
  const safe = Array.isArray(variants) ? variants : [];
  if (!safe.length) return null;

  const validPriced = safe.filter(isPriced);
  const pricedPool = validPriced.length ? validPriced : safe;
  const stocked = pricedPool.filter((v) => getStock(v) > 0);
  const pool = stocked.length ? stocked : pricedPool;

  return pool
    .slice()
    .sort((a, b) => {
      const priceDiff = getEffectivePrice(a) - getEffectivePrice(b);
      if (priceDiff !== 0) return priceDiff;

      const discDiff = getDiscountPercent(b) - getDiscountPercent(a);
      if (discDiff !== 0) return discDiff;

      const stockDiff = getStock(b) - getStock(a);
      if (stockDiff !== 0) return stockDiff;

      return Number(b.id ?? 0) - Number(a.id ?? 0);
    })[0];
}

export function extractVariableSelection(
  variant: Pick<DetailVariant, "attributes"> | null | undefined,
  variableNames: Set<string>,
): Record<string, string> {
  const next: Record<string, string> = {};
  if (!variant) return next;
  const normalized = normalizeAttributes(variant.attributes);
  for (const name of variableNames) {
    if (name in normalized) {
      next[name] = normalized[name];
    }
  }
  return next;
}

export function clampDetailQuantity(quantity: number, stockQuantity: number): number {
  const stock = getStock({ stock_quantity: stockQuantity });
  if (stock <= 0) return 1;
  const q = Number.isFinite(quantity) ? Math.floor(quantity) : 1;
  return Math.min(stock, Math.max(1, q));
}

export function reconcileQuantityForVariant(
  variant: Pick<DetailVariant, "id" | "stock_quantity"> | null | undefined,
  cartItems: DetailCartLine[] | null | undefined,
): number {
  if (!variant) return 1;
  const stock = getStock(variant);
  if (stock <= 0) return 1;
  const existing = (cartItems || []).find((i) => i.variantId === variant.id);
  if (!existing) return 1;
  return clampDetailQuantity(existing.quantity, stock);
}

/**
 * Resolves the initial variant and quantity on product load:
 * - Restores a valid existing cart line for this product BEFORE using the fallback default.
 * - Falls back to `pickDefaultVariant` when no matching cart line exists.
 */
export function resolveInitialVariantSelection<V extends DetailVariant>(
  variants: V[] | null | undefined,
  typeAttributes: DetailAttribute[] | null | undefined,
  cartItems: DetailCartLine[] | null | undefined,
  productId: number,
): InitialVariantResolution<V> {
  const safeVariants = Array.isArray(variants) ? variants : [];
  if (!safeVariants.length) {
    return { selectedOptions: {}, variant: null, quantity: 1, restoredFromCart: false };
  }

  const { variableNames } = categorizeProductAttributes(typeAttributes, safeVariants);
  const matchingLines = (cartItems || [])
    .filter((i) => i.productId === productId)
    .map((line) => ({ line, variant: safeVariants.find((v) => v.id === line.variantId) }))
    .filter((entry): entry is { line: DetailCartLine; variant: V } => Boolean(entry.variant));

  if (matchingLines.length > 0) {
    const preferred = matchingLines.find((entry) => getStock(entry.variant) > 0) ?? matchingLines[0];
    return {
      selectedOptions: extractVariableSelection(preferred.variant, variableNames),
      variant: preferred.variant,
      quantity: clampDetailQuantity(preferred.line.quantity, preferred.variant.stock_quantity),
      restoredFromCart: true,
    };
  }

  const best = pickDefaultVariant(safeVariants);
  if (!best) {
    return { selectedOptions: {}, variant: null, quantity: 1, restoredFromCart: false };
  }

  return {
    selectedOptions: extractVariableSelection(best, variableNames),
    variant: best,
    quantity: 1,
    restoredFromCart: false,
  };
}

function variantMatchesSelections(
  variant: DetailVariant,
  selections: Record<string, string>,
): boolean {
  const normalized = normalizeAttributes(variant.attributes);
  for (const [key, val] of Object.entries(selections)) {
    if (val === "" || val === undefined) continue;
    if (normalized[key] !== val) return false;
  }
  return true;
}

export function findMatchingVariant<V extends DetailVariant>(
  variants: V[] | null | undefined,
  selectedOptions: Record<string, string>,
  fixedAttributes: { name: string; value: string }[],
  variableAttributes: DetailAttribute[],
): V | null {
  const safeVariants = Array.isArray(variants) ? variants : [];
  if (!safeVariants.length) return null;

  // Single variant with no selectable options
  if (variableAttributes.length === 0) {
    return safeVariants.length === 1 ? safeVariants[0] : pickDefaultVariant(safeVariants);
  }

  // Wait until every variable attribute has a selection
  for (const attr of variableAttributes) {
    if (!selectedOptions[attr.name]) return null;
  }

  const combined: Record<string, string> = {};
  for (const f of fixedAttributes) combined[f.name] = f.value;
  for (const attr of variableAttributes) {
    combined[attr.name] = selectedOptions[attr.name];
  }

  const exact = safeVariants.filter((variant) => variantMatchesSelections(variant, combined));
  if (!exact.length) return null;
  if (exact.length === 1) return exact[0];
  return pickDefaultVariant(exact);
}

/**
 * Evaluates each option value of a variable attribute against actual variant combinations,
 * using all *other* currently selected variable attributes and fixed attributes.
 * Never hard-disables switching to another valid combination.
 */
export function getAttributeOptionStates(
  variants: DetailVariant[] | null | undefined,
  attributeName: string,
  values: string[],
  selectedOptions: Record<string, string>,
  fixedAttributes: { name: string; value: string }[],
): OptionState[] {
  const safeVariants = Array.isArray(variants) ? variants : [];
  const baseCriteria: Record<string, string> = {};

  for (const f of fixedAttributes) {
    if (f.name !== attributeName) baseCriteria[f.name] = f.value;
  }
  for (const [k, v] of Object.entries(selectedOptions)) {
    if (k !== attributeName && v) baseCriteria[k] = v;
  }

  return values.map((value) => {
    const criteria = { ...baseCriteria, [attributeName]: value };
    const matching = safeVariants.filter((v) => variantMatchesSelections(v, criteria));
    const inStockCount = matching.filter((v) => getStock(v) > 0).length;

    let status: OptionStatus;
    if (selectedOptions[attributeName] === value) {
      status = "selected";
    } else if (matching.length === 0) {
      status = "impossible";
    } else if (inStockCount > 0) {
      status = "available";
    } else {
      status = "soldOut";
    }

    return {
      value,
      status,
      matchingVariantCount: matching.length,
      inStockCount,
    };
  });
}

/**
 * Finds the best in-stock recovery variant sharing the most attributes with `preferredOptions`.
 * Falls back to `pickDefaultVariant` if nothing shares a key.
 */
export function findClosestAvailableVariant<V extends DetailVariant>(
  variants: V[] | null | undefined,
  preferredOptions: Record<string, string>,
): V | null {
  const safeVariants = Array.isArray(variants) ? variants : [];
  if (!safeVariants.length) return null;

  const inStock = safeVariants.filter((v) => getStock(v) > 0);
  if (!inStock.length) return pickDefaultVariant(safeVariants);

  const entries = Object.entries(preferredOptions).filter(([, val]) => Boolean(val));
  if (!entries.length) return pickDefaultVariant(inStock);

  const scored = inStock.map((variant) => {
    const norm = normalizeAttributes(variant.attributes);
    let score = 0;
    for (const [k, val] of entries) {
      if (norm[k] === val) score += 1;
    }
    return { variant, score };
  });

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    const priceDiff = getEffectivePrice(a.variant) - getEffectivePrice(b.variant);
    if (priceDiff !== 0) return priceDiff;
    return Number(b.variant.id ?? 0) - Number(a.variant.id ?? 0);
  });

  return scored[0]?.variant ?? pickDefaultVariant(inStock);
}

/**
 * Neutral comment author label — strictly independent of the viewer's role.
 * Shows the real available name or a neutral fallback.
 */
export function getCommentAuthorLabel(comment: { user_full_name?: string | null } | null | undefined): string {
  const name = comment?.user_full_name?.trim();
  return name || NEUTRAL_COMMENT_AUTHOR;
}

export function resolveProductImageUrl(
  url: string | null | undefined,
  failedUrls?: Set<string> | null,
  fallback: string = PRODUCT_IMAGE_FALLBACK,
): string {
  const trimmed = typeof url === "string" ? url.trim() : "";
  if (!trimmed) return fallback;
  if (failedUrls && failedUrls.has(trimmed)) return fallback;
  return trimmed;
}

/**
 * Normalizes the gallery image list. Always returns at least one entry (fallback)
 * so the square gallery frame stays stable even when a product has no images.
 */
export function normalizeGalleryImages(
  imageUrls: string[] | null | undefined,
  failedUrls?: Set<string> | null,
  fallback: string = PRODUCT_IMAGE_FALLBACK,
): string[] {
  const valid = (imageUrls || []).map((u) => (typeof u === "string" ? u.trim() : "")).filter(Boolean);
  if (!valid.length) return [fallback];
  return valid.map((u) => (failedUrls?.has(u) ? fallback : u));
}
