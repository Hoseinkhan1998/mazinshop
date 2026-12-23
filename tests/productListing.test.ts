import { describe, expect, it, vi } from "vitest";
import { useListingResource } from "../composables/useListingResource";
import {
  changeListingCategory, clampSliderRange, computeSliderStep, emptyRefinements, formatPriceInput, listingDraft,
  listingQuery, listingStatsQuery, parseListingQuery, parsePrice, resolvePriceBounds, setAttributeFilter, validatePriceRange,
} from "../utils/productListing";

describe("product listing URL", () => {
  it("round trips Persian punctuation, zero and attribute values through encoded query parameters", () => {
    const filters = { "رنگ، طرح": ['دودی + قرمز، «مات»', "آبی & سبز"] };
    const state = parseListingQuery({ type: "56", sort: "priceDesc", minPrice: "۰", maxPrice: "۱٬۳۹۰٬۰۰۰", filters: JSON.stringify(filters) });
    const query = listingQuery(state);
    const decoded = Object.fromEntries(new URLSearchParams(new URLSearchParams(query).toString()));
    expect(query).toMatchObject({ type: "56", minPrice: "0", maxPrice: "1390000", sort: "priceDesc" });
    expect(parseListingQuery(decoded)).toEqual(state);
    const search = parseListingQuery({ type: "56", search: "  گلدان، کد + ۵ & ۶  ", filters: query.filters, discounted: "1" });
    expect(listingQuery(search)).toEqual({ type: "56", search: "گلدان، کد + ۵ & ۶", discounted: "1" });
  });

  it("discards repeated, malformed and inverted parameters safely", () => {
    expect(listingQuery(parseListingQuery({
      type: ["56", "57"], search: ["a", "b"], discounted: ["1"], sort: "ascending", minPrice: "Infinity",
      maxPrice: "-1", filters: "{broken",
    }))).toEqual({});
    expect(listingQuery(parseListingQuery({ type: "56", minPrice: "100", maxPrice: "0", filters: '{"رنگ":[34],"جنس":"چوب"}' }))).toEqual({ type: "56" });
    expect(listingQuery(parseListingQuery({ type: "56", minPrice: "xyz", maxPrice: "0" }))).toEqual({ type: "56", maxPrice: "0" });
    expect(listingQuery(parseListingQuery({ type: "0", sort: "newest", minPrice: "9007199254740992", search: " " }))).toEqual({});
  });

  it("keeps context when removing refinements and drops attributes on category changes", () => {
    const state = parseListingQuery({ type: "56", discounted: "1", sort: "priceAsc", minPrice: "0", maxPrice: "900000", filters: '{"رنگ":["دودی"]}' });
    expect(listingQuery({ ...state, ...emptyRefinements() })).toEqual({ type: "56", discounted: "1" });
    expect(listingQuery(changeListingCategory(state, 57))).toEqual({ type: "57", discounted: "1", sort: "priceAsc", minPrice: "0", maxPrice: "900000" });
    expect(changeListingCategory(state, 56).filters).toEqual({ "رنگ": ["دودی"] });
    expect(changeListingCategory({ ...state, search: "گلدان" }, undefined).search).toBe("گلدان");
    expect(setAttributeFilter({ "رنگ": ["دودی"], "جنس": ["شیشه"] }, "رنگ", "دودی", false)).toEqual({ "جنس": ["شیشه"] });
  });

  it("derives price stats only from a supported matching context", () => {
    const query = { type: "56", sort: "priceDesc", minPrice: "0", maxPrice: "1", filters: '{"رنگ":["دودی"]}' };
    expect(listingStatsQuery(parseListingQuery(query))).toEqual({ type: "56", filters: '{"رنگ":["دودی"]}' });
    expect(listingStatsQuery(parseListingQuery({ ...query, search: "PRD000019" }))).toEqual({ type: "56", search: "PRD000019" });
    expect(listingStatsQuery(parseListingQuery({ ...query, discounted: "1" }))).toBeNull();
  });

  it("validates Persian and Latin price inputs without rounding or clamping", () => {
    expect(parsePrice("١٬٣٩٠٬٠٠٠")).toBe(1390000);
    expect(validatePriceRange("۰", "1,390,000")).toEqual({ minPrice: 0, maxPrice: 1390000 });
    expect(validatePriceRange("", "0")).toEqual({ minPrice: undefined, maxPrice: 0 });
    for (const invalid of ["منفی", "-1", "3e5", "۱٫۵", "18,00", "1 0"]) expect(parsePrice(invalid)).toBeNull();
    expect(validatePriceRange("۱", "۰").error).toBeTruthy();
  });
});

describe("listing resources", () => {
  it.each(["products", "stats", "category options"])("cancels and ignores a stale %s response", async () => {
    let finishOld!: (value: string) => void;
    let rejectCurrent!: (reason: Error) => void;
    const fetchValue = vi.fn<(key: string, signal: AbortSignal) => Promise<string>>()
      .mockImplementationOnce(() => new Promise(resolve => { finishOld = resolve; }))
      .mockImplementationOnce(() => new Promise((_resolve, reject) => { rejectCurrent = reject; }))
      .mockResolvedValueOnce("latest");
    const resource = useListingResource(fetchValue);
    const old = resource.load("56");
    await resource.load("56");
    expect(fetchValue).toHaveBeenCalledTimes(1);

    const latest = resource.load("57");
    expect(fetchValue.mock.calls[0][1].aborted).toBe(true);
    finishOld("stale");
    await old;
    expect(resource.status.value).toBe("loading");
    expect(resource.data.value).toBeUndefined();

    rejectCurrent(new Error("network error"));
    await latest;
    expect(resource.status.value).toBe("error");
    await resource.load("57", true);
    expect(resource.status.value).toBe("success");
    expect(resource.data.value).toBe("latest");
    await resource.load(null);
    expect(resource.status.value).toBe("idle");
    expect(resource.data.value).toBeUndefined();
  });

  it("does not allow a canceled error to replace current results", async () => {
    let rejectOld!: (reason: Error) => void;
    const fetchValue = vi.fn<(key: string, signal: AbortSignal) => Promise<string>>()
      .mockImplementationOnce(() => new Promise((_resolve, reject) => { rejectOld = reject; }))
      .mockResolvedValueOnce("latest");
    const resource = useListingResource(fetchValue);
    const old = resource.load("old");
    await resource.load("new");
    rejectOld(new Error("late failure"));
    await old;
    expect(resource.status.value).toBe("success");
    expect(resource.data.value).toBe("latest");
  });
});

describe("price slider helpers", () => {
  it("computes human-friendly steps based on range span", () => {
    expect(computeSliderStep(100, 500)).toBe(1);
    expect(computeSliderStep(1000, 50000)).toBe(1000);
    expect(computeSliderStep(100000, 350000)).toBe(5000);
    expect(computeSliderStep(100000, 1500000)).toBe(10000);
    expect(computeSliderStep(0, 6000000)).toBe(50000);
    expect(computeSliderStep(500, 500)).toBe(1);
  });

  it("clamps and orders slider range thumbs within bounds", () => {
    expect(clampSliderRange(200, 800, 100, 1000)).toEqual([200, 800]);
    expect(clampSliderRange(-50, 2000, 100, 1000)).toEqual([100, 1000]);
    expect(clampSliderRange(900, 300, 100, 1000)).toEqual([300, 900]);
    expect(clampSliderRange(Number.NaN, Number.NaN, 100, 1000)).toEqual([100, 1000]);
  });

  it("resolves price bounds from server stats or falls back to product prices", () => {
    expect(resolvePriceBounds({ min: 150000, max: 950000 })).toEqual({ min: 150000, max: 950000, valid: true });
    expect(resolvePriceBounds({ min: 500, max: 500 })).toEqual({ min: 0, max: 0, valid: false });
    expect(
      resolvePriceBounds(null, [
        { product_variants: [{ price: 400000, discounted_price: 320000, discount_percent: 20, stock_quantity: 2 }] },
        { product_variants: [{ price: 900000, discounted_price: null, discount_percent: 0, stock_quantity: 5 }] },
      ]),
    ).toEqual({ min: 320000, max: 900000, valid: true });
    expect(resolvePriceBounds(null, [])).toEqual({ min: 0, max: 0, valid: false });
  });

  it("formats price inputs and listing drafts with Persian digits and thousand separators", () => {
    expect(formatPriceInput("")).toBe("");
    expect(formatPriceInput("150000")).toBe("۱۵۰٬۰۰۰");
    expect(formatPriceInput("۱۵۰۰۰۰")).toBe("۱۵۰٬۰۰۰");
    expect(formatPriceInput("abc12٬345")).toBe("۱۲٬۳۴۵");
    expect(listingDraft({ sort: "newest", minPrice: 65000, maxPrice: 1420000, filters: {} })).toMatchObject({
      min: "۶۵٬۰۰۰",
      max: "۱٬۴۲۰٬۰۰۰",
    });
  });
});
