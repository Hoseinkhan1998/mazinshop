// Pure cart maths (totals, merge, clamp, revalidation diff). No Nuxt imports so it is unit-testable.
import { getEffectivePrice, getDiscountPercent, hasDiscount } from "./pricing";

export interface CartItem {
  variantId: number;
  productId: number;
  quantity: number;
  name: string;
  variantName: string;
  price: number; // original price
  unitPrice: number; // effective price (discount applied)
  discountPercent: number;
  image: string;
  stock: number;
}

export interface LiveVariant {
  id: number;
  price: number | string;
  discounted_price?: number | string | null;
  discount_percent?: number | string | null;
  stock_quantity: number | string | null;
}

export type CartChange = { kind: "removed" | "stock" | "price"; name: string };

export const clampQuantity = (quantity: number, stock: number): number => Math.max(0, Math.min(Math.floor(quantity), Math.max(0, Math.floor(stock))));

export const cartTotal = (items: CartItem[]): number => items.reduce((t, i) => t + i.unitPrice * i.quantity, 0);

export const cartSavings = (items: CartItem[]): number => items.reduce((t, i) => t + Math.max(0, i.price - i.unitPrice) * i.quantity, 0);

export const cartItemCount = (items: CartItem[]): number => items.reduce((t, i) => t + i.quantity, 0);

/** Accepts the old localStorage shape (no unitPrice/discountPercent) and returns a valid CartItem, or null if unusable. */
export function normalizeStoredItem(raw: any): CartItem | null {
  if (!raw || typeof raw !== "object") return null;
  const variantId = Number(raw.variantId);
  const price = Number(raw.price);
  const quantity = Math.floor(Number(raw.quantity));
  if (!Number.isFinite(variantId) || !Number.isFinite(price) || !Number.isFinite(quantity) || quantity <= 0) return null;
  const unitPrice = Number.isFinite(Number(raw.unitPrice)) && raw.unitPrice !== null && raw.unitPrice !== undefined ? Number(raw.unitPrice) : price;
  return {
    variantId,
    productId: Number(raw.productId),
    quantity,
    name: String(raw.name ?? ""),
    variantName: String(raw.variantName ?? ""),
    price,
    unitPrice,
    discountPercent: Number(raw.discountPercent) || 0,
    image: String(raw.image ?? ""),
    stock: Number.isFinite(Number(raw.stock)) ? Number(raw.stock) : 0,
  };
}

/** Merges guest + account lines: one entry per variant, quantities summed and capped at stock. */
export function mergeCartLines(dbItems: CartItem[], localItems: CartItem[]): { variantId: number; quantity: number }[] {
  const map = new Map<number, { quantity: number; stock: number }>();
  for (const it of [...dbItems, ...localItems]) {
    const cur = map.get(it.variantId);
    if (cur) {
      cur.quantity += it.quantity;
      cur.stock = Math.min(cur.stock, it.stock);
    } else {
      map.set(it.variantId, { quantity: it.quantity, stock: it.stock });
    }
  }
  const out: { variantId: number; quantity: number }[] = [];
  for (const [variantId, v] of map) {
    const quantity = clampQuantity(v.quantity, v.stock);
    if (quantity > 0) out.push({ variantId, quantity });
  }
  return out;
}

/** Compares cart lines with live variant data: refreshes prices/stock, clamps quantity, drops missing / out-of-stock lines. */
export function reconcileCart(items: CartItem[], live: LiveVariant[]): { items: CartItem[]; changes: CartChange[] } {
  const byId = new Map(live.map((v) => [Number(v.id), v]));
  const changes: CartChange[] = [];
  const next: CartItem[] = [];
  for (const item of items) {
    const v = byId.get(item.variantId);
    const stock = v ? Math.max(0, Number(v.stock_quantity) || 0) : 0;
    if (!v || stock <= 0) {
      changes.push({ kind: "removed", name: item.name });
      continue;
    }
    const unitPrice = getEffectivePrice(v);
    const price = Number(v.price);
    const quantity = clampQuantity(item.quantity, stock);
    if (quantity < item.quantity) changes.push({ kind: "stock", name: item.name });
    if (unitPrice !== item.unitPrice) changes.push({ kind: "price", name: item.name });
    next.push({ ...item, price, unitPrice, discountPercent: hasDiscount(v) ? getDiscountPercent(v) : 0, stock, quantity });
  }
  return { items: next, changes };
}

export function describeChange(c: CartChange): string {
  if (c.kind === "removed") return `«${c.name}» ناموجود شد و از سبد حذف شد`;
  if (c.kind === "stock") return `موجودی «${c.name}» کم شد و تعداد اصلاح شد`;
  return `قیمت «${c.name}» تغییر کرد`;
}

export const describeChanges = (changes: CartChange[]): string => changes.map(describeChange).join("؛ ");
