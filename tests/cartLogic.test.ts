import { describe, it, expect } from "vitest";
import { cartTotal, cartSavings, clampQuantity, normalizeStoredItem, mergeCartLines, reconcileCart, type CartItem } from "../utils/cartLogic";

const item = (o: Partial<CartItem> = {}): CartItem => ({
  variantId: 1, productId: 1, quantity: 1, name: "A", variantName: "", price: 1000, unitPrice: 800, discountPercent: 20, image: "", stock: 5, ...o,
});

describe("cart logic", () => {
  it("totals use unitPrice and savings use the difference", () => {
    const items = [item({ quantity: 2 }), item({ variantId: 2, price: 500, unitPrice: 500, quantity: 1 })];
    expect(cartTotal(items)).toBe(2100);
    expect(cartSavings(items)).toBe(400);
  });
  it("clamps quantity to stock", () => {
    expect(clampQuantity(10, 3)).toBe(3);
    expect(clampQuantity(2, 0)).toBe(0);
  });
  it("upgrades the old localStorage shape (no unitPrice)", () => {
    const old = { variantId: 7, productId: 2, quantity: 2, name: "x", variantName: "y", price: 900, image: "", stock: 4 };
    const n = normalizeStoredItem(old)!;
    expect(n.unitPrice).toBe(900);
    expect(n.discountPercent).toBe(0);
    expect(normalizeStoredItem({ foo: 1 })).toBeNull();
  });
  it("merges guest and account lines without duplicates and caps at stock", () => {
    const db = [item({ variantId: 1, quantity: 3, stock: 4 })];
    const local = [item({ variantId: 1, quantity: 3, stock: 4 }), item({ variantId: 2, quantity: 1, stock: 2 })];
    expect(mergeCartLines(db, local)).toEqual([{ variantId: 1, quantity: 4 }, { variantId: 2, quantity: 1 }]);
  });
  it("reconciles with live data: price change, stock clamp, removal", () => {
    const items = [item({ variantId: 1, quantity: 5 }), item({ variantId: 2, name: "B" }), item({ variantId: 3, name: "C" })];
    const live = [
      { id: 1, price: 1000, discounted_price: 700, discount_percent: 30, stock_quantity: 2 },
      { id: 2, price: 1000, discounted_price: 800, discount_percent: 20, stock_quantity: 0 },
    ];
    const { items: next, changes } = reconcileCart(items, live);
    expect(next).toHaveLength(1);
    expect(next[0]).toMatchObject({ variantId: 1, quantity: 2, unitPrice: 700, discountPercent: 30, stock: 2 });
    expect(changes.map((c) => c.kind).sort()).toEqual(["price", "removed", "removed", "stock"]);
  });
});
