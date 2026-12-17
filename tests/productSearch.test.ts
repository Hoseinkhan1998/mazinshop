import { afterEach, describe, expect, it, vi } from "vitest";
import { useProductSuggestions } from "../composables/useProductSuggestions";
import { generateProducts50 } from "../server/utils/generateProducts";
import { parseSuggestionQuery, productSearchFilter } from "../server/utils/searchFilter";
import { matchesProductSearch, searchDestination, suggestionPrice, type SearchProduct } from "../utils/productSearch";

const jar: SearchProduct = {
  id: 5, title: "بانکه شیشه‌ای", product_code: "PRD-005", type_id: 2,
  created_at: "2026-01-01", image_urls: null, types: null,
  product_variants: [
    { id: 1, price: 500, discounted_price: 400, discount_percent: 20, stock_quantity: 3 },
    { id: 2, price: 250, stock_quantity: 0 },
  ],
};

afterEach(() => vi.useRealTimers());

describe("product search", () => {
  it("finds literal title and case-insensitive code matches before fallback items", () => {
    const other = { ...jar, id: 6, title: "شمع", product_code: "PRD-006", type_id: 3, created_at: "2026-12-01" };
    expect(matchesProductSearch(jar, "بانکه شیشه")).toBe(true);
    expect(matchesProductSearch(jar, "prd-005")).toBe(true);
    expect(matchesProductSearch(jar, "%")).toBe(false);
    expect(generateProducts50({ allProducts: [other, jar], q: "prd-005", primaryTypeId: 3 }).list.map(p => p.id)).toEqual([5, 6]);
  });

  it("quotes logic punctuation and escapes regex metacharacters", () => {
    const literal = 'x,("y")*_%';
    expect(productSearchFilter(literal)).toBe(
      String.raw`title.imatch."x,\\(\"y\"\\)\\*_%",product_code.imatch."x,\\(\"y\"\\)\\*_%"`,
    );
    expect(parseSuggestionQuery(["jar", "vase"], undefined)).toBeNull();
    expect(parseSuggestionQuery("  جار ", "-7")).toEqual({ q: "جار", limit: 1 });
    expect(parseSuggestionQuery("کد", "200")).toEqual({ q: "کد", limit: 100 });
  });

  it("keeps the query and optional category without carrying over old filters", () => {
    expect(searchDestination(" ب ")).toEqual({ path: "/products", query: { search: "ب" } });
    expect(searchDestination(" کد + ۵ ", 2)).toEqual({ path: "/products", query: { search: "کد + ۵", type: 2 } });
    expect(searchDestination(" ")).toBeUndefined();
  });

  it("uses the stocked variant and handles missing and unavailable variants", () => {
    expect(suggestionPrice(jar)).toEqual({ price: 400, originalPrice: 500, percent: 20, outOfStock: false });
    expect(suggestionPrice({ product_variants: jar.product_variants!.slice(1) }).outOfStock).toBe(true);
    expect(suggestionPrice({ product_variants: null }).outOfStock).toBe(true);
  });

  it("skips short input and clears scheduled requests", async () => {
    vi.useFakeTimers();
    const fetchProducts = vi.fn(async () => [jar]);
    const state = useProductSuggestions(fetchProducts);
    state.search(" ب ");
    await vi.runAllTimersAsync();
    expect(fetchProducts).not.toHaveBeenCalled();
    state.search("بانکه");
    state.clear();
    await vi.runAllTimersAsync();
    expect(fetchProducts).not.toHaveBeenCalled();
    expect(state.status.value).toBe("idle");
  });

  it("ignores stale success and failure even when mocked I/O ignores cancellation", async () => {
    vi.useFakeTimers();
    let finish!: (products: SearchProduct[]) => void;
    let reject!: () => void;
    const fetchProducts = vi.fn()
      .mockImplementationOnce(() => new Promise(resolve => { finish = resolve; }))
      .mockImplementationOnce(() => new Promise((_resolve, fail) => { reject = () => fail(new Error()); }))
      .mockResolvedValue([jar]);
    const state = useProductSuggestions(fetchProducts);
    state.search("بانکه");
    await vi.runAllTimersAsync();
    state.search("شمع");
    await vi.runAllTimersAsync();
    finish([jar]);
    await Promise.resolve();
    expect(fetchProducts.mock.calls[0][1].aborted).toBe(true);
    expect(state.status.value).toBe("loading");
    expect(state.results.value).toEqual([]);
    state.clear();
    reject();
    await Promise.resolve();
    expect(state.status.value).toBe("idle");
    state.search("کد");
    await vi.runAllTimersAsync();
    expect(state.results.value).toEqual([jar]);
  });

  it("keeps fresh suggestions after clearing an in-flight search on navigation", async () => {
    vi.useFakeTimers();
    let finishPrevious!: (products: SearchProduct[]) => void;
    const fetchProducts = vi.fn()
      .mockImplementationOnce(() => new Promise(resolve => { finishPrevious = resolve; }))
      .mockResolvedValueOnce([jar]);
    const state = useProductSuggestions(fetchProducts);

    state.search("شمع");
    await vi.advanceTimersByTimeAsync(350);
    state.clear();
    expect(fetchProducts.mock.calls[0][1].aborted).toBe(true);

    state.search("PRD-005");
    await vi.advanceTimersByTimeAsync(350);
    expect(state.status.value).toBe("success");
    expect(state.results.value).toEqual([jar]);

    finishPrevious([]);
    await Promise.resolve();
    expect(state.status.value).toBe("success");
    expect(state.results.value).toEqual([jar]);
  });

  it("reports a failed request and recovers when the same query is retried", async () => {
    vi.useFakeTimers();
    const fetchProducts = vi.fn().mockRejectedValueOnce(new Error()).mockResolvedValue([jar]);
    const state = useProductSuggestions(fetchProducts);
    state.search("بانکه");
    await vi.runAllTimersAsync();
    expect(state.status.value).toBe("error");
    state.search("بانکه", 0);
    await vi.runAllTimersAsync();
    expect(state.status.value).toBe("success");
    expect(state.results.value).toEqual([jar]);
  });
});
