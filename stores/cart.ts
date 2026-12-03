// stores/cart.ts
import { defineStore } from "pinia";
import { ref, computed, watch } from "vue";
import { useAuthStore } from "./auth";
import type { Product, ProductVariant } from "~/types/Product";
import axios from "axios";
import { getEffectivePrice, getDiscountPercent, hasDiscount } from "~/utils/pricing";
import {
  type CartItem,
  type LiveVariant,
  cartTotal,
  cartSavings,
  cartItemCount,
  normalizeStoredItem,
  mergeCartLines,
  reconcileCart,
  describeChanges,
  clampQuantity,
} from "~/utils/cartLogic";
import { useToast } from "~/composables/useToast";

export type { CartItem } from "~/utils/cartLogic";

const hydrated = ref(false);
const LOCAL_STORAGE_KEY = "mazinshop_cart";
const REVALIDATE_MIN_INTERVAL_MS = 30_000;

export const useCartStore = defineStore("cart", () => {
  const { $supabase, $config } = useNuxtApp();
  const authStore = useAuthStore();
  const { trigger: showToast } = useToast();

  // --- STATE ---
  const items = ref<CartItem[]>([]);
  const loading = ref(false); // برای نمایش لودینگ هنگام سینک با دیتابیس
  let lastRevalidatedAt = 0;
  let revalidating: Promise<void> | null = null;

  // --- PRIVATE FUNCTIONS (توابع داخلی) ---

  const _authHeaders = async () => {
    const {
      data: { session },
    } = await $supabase.auth.getSession();
    const token = session?.access_token;
    if (!token) throw new Error("User not authenticated");
    return { apikey: $config.public.supabaseKey, Authorization: `Bearer ${token}` };
  };

  // ۱. ذخیره در لوکال استوریج
  const _saveToLocalStorage = () => {
    if (import.meta.server) return;
    // فقط بعد از هیدراته شدن و فقط وقتی کاربر لاگین نیست
    if (hydrated.value && !authStore.isLoggedIn) {
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(items.value));
    }
  };

  const _readLocalCart = (): CartItem[] => {
    try {
      const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(parsed)) return [];
      // old shape (without unitPrice) is upgraded here; prices are refreshed by revalidate()
      return parsed.map(normalizeStoredItem).filter((i): i is CartItem => !!i);
    } catch {
      localStorage.removeItem(LOCAL_STORAGE_KEY);
      return [];
    }
  };

  // ۲. واکشی سبد خرید از دیتابیس
  const _fetchDbCart = async (): Promise<CartItem[]> => {
    if (import.meta.server || !authStore.user) return [];
    const url = `${$config.public.supabaseUrl}/rest/v1/cart_items?select=*,product_variants(price,discounted_price,discount_percent,stock_quantity,attributes,products(id,title,image_urls))`;
    try {
      const response = await axios.get(url, { headers: await _authHeaders() });

      // تبدیل داده‌های دیتابیس به فرمت CartItem
      return response.data
        .filter((item: any) => item.product_variants?.products)
        .map((item: any): CartItem => {
          const v = item.product_variants;
          return {
            variantId: item.variant_id,
            productId: v.products.id,
            quantity: item.quantity,
            name: v.products.title,
            variantName: Object.entries(v.attributes || {})
              .map(([k, val]) => `${k}: ${val}`)
              .join(" - "),
            price: Number(v.price),
            unitPrice: getEffectivePrice(v),
            discountPercent: hasDiscount(v) ? getDiscountPercent(v) : 0,
            image: v.products.image_urls?.[0] || "",
            stock: v.stock_quantity,
          };
        });
    } catch (error) {
      console.error("Error fetching DB cart:", error);
      return [];
    }
  };

  // ۳. افزودن/آپدیت (upsert) — با UNIQUE(user_id, variant_id) هرگز ردیف تکراری ساخته نمی‌شود
  const _upsertItemInDb = async (variantId: number, quantity: number) => {
    if (!authStore.user) throw new Error("User not authenticated");
    const url = `${$config.public.supabaseUrl}/rest/v1/cart_items?on_conflict=user_id,variant_id`;
    await axios.post(
      url,
      { user_id: authStore.user.id, variant_id: variantId, quantity },
      { headers: { ...(await _authHeaders()), Prefer: "resolution=merge-duplicates,return=minimal" } }
    );
  };

  // ۴. حذف آیتم از دیتابیس
  const _removeItemFromDb = async (variantId: number) => {
    const url = `${$config.public.supabaseUrl}/rest/v1/cart_items?variant_id=eq.${variantId}`;
    await axios.delete(url, { headers: await _authHeaders() });
  };

  // ۵. اطلاعات زندهٔ نسخه‌ها (قیمت/تخفیف/موجودی)
  const _fetchLiveVariants = async (ids: number[]): Promise<LiveVariant[] | null> => {
    if (!ids.length) return [];
    const { data, error } = await $supabase.from("product_variants").select("id,price,discounted_price,discount_percent,stock_quantity").in("id", ids);
    if (error) {
      console.error("Error fetching live variants:", error);
      return null; // network error: keep the cart as-is instead of wiping it
    }
    return data as LiveVariant[];
  };

  // --- PUBLIC ACTIONS (توابع عمومی) ---

  /**
   * Re-checks every line against live prices/stock: refreshes prices, clamps quantity to stock,
   * drops deleted / out-of-stock variants and tells the user (Persian toast) what changed.
   */
  const revalidate = async (opts: { force?: boolean; silent?: boolean } = {}) => {
    if (import.meta.server || items.value.length === 0) return;
    if (revalidating) return revalidating;
    if (!opts.force && Date.now() - lastRevalidatedAt < REVALIDATE_MIN_INTERVAL_MS) return;

    revalidating = (async () => {
      try {
        const live = await _fetchLiveVariants(items.value.map((i) => i.variantId));
        if (!live) return;
        const before = items.value;
        const { items: next, changes } = reconcileCart(before, live);
        lastRevalidatedAt = Date.now();

        if (authStore.isLoggedIn) {
          for (const old of before) {
            const kept = next.find((n) => n.variantId === old.variantId);
            if (!kept) await _removeItemFromDb(old.variantId).catch((e) => console.error(e));
            else if (kept.quantity !== old.quantity) await _upsertItemInDb(kept.variantId, kept.quantity).catch((e) => console.error(e));
          }
        }
        items.value = next;
        _saveToLocalStorage();
        if (changes.length && !opts.silent) showToast(describeChanges(changes), "info");
      } finally {
        revalidating = null;
      }
    })();
    return revalidating;
  };

  // این تابع باید در پلاگین auth فراخوانی شود
  const initializeCart = async () => {
    if (import.meta.server) return; // فقط کلاینت
    loading.value = true;

    items.value = authStore.isLoggedIn ? await _fetchDbCart() : _readLocalCart();

    loading.value = false;
    hydrated.value = true; // ← خیلی مهم
    await revalidate();
  };

  // افزودن آیتم (منطق هیبریدی)
  const addItem = async (product: Product, variant: ProductVariant, quantity: number) => {
    const existingItem = items.value.find((item) => item.variantId === variant.id);
    const newQuantity = (existingItem ? existingItem.quantity : 0) + quantity;

    if (newQuantity > variant.stock_quantity) {
      throw new Error("تعداد درخواستی بیشتر از موجودی انبار است.");
    }

    if (authStore.isLoggedIn) {
      loading.value = true;
      try {
        await _upsertItemInDb(variant.id, newQuantity);
        items.value = await _fetchDbCart(); // بازخوانی سبد خرید از دیتابیس
      } catch (error) {
        console.error("Error adding item to DB:", error);
        throw new Error("خطا در افزودن به سبد خرید");
      } finally {
        loading.value = false;
      }
    } else {
      const unitPrice = getEffectivePrice(variant);
      if (existingItem) {
        existingItem.quantity = newQuantity;
        existingItem.price = Number(variant.price);
        existingItem.unitPrice = unitPrice;
        existingItem.discountPercent = hasDiscount(variant) ? getDiscountPercent(variant) : 0;
        existingItem.stock = variant.stock_quantity;
      } else {
        items.value.push({
          variantId: variant.id,
          productId: product.id,
          quantity: quantity,
          name: product.title,
          variantName: Object.entries(variant.attributes)
            .map(([k, v]) => `${k}: ${v}`)
            .join(" - "),
          price: Number(variant.price),
          unitPrice,
          discountPercent: hasDiscount(variant) ? getDiscountPercent(variant) : 0,
          image: product.image_urls[0] || "",
          stock: variant.stock_quantity,
        });
      }
      _saveToLocalStorage();
    }
  };

  // آپدیت تعداد (منطق هیبریدی)
  const updateQuantity = async (variantId: number, newQuantity: number) => {
    const item = items.value.find((i) => i.variantId === variantId);
    if (!item) return;

    if (newQuantity <= 0) {
      await removeItem(variantId);
      return;
    }
    if (newQuantity > item.stock) {
      throw new Error("تعداد درخواستی بیشتر از موجودی انبار است.");
    }

    item.quantity = newQuantity;
    if (authStore.isLoggedIn) {
      await _upsertItemInDb(variantId, newQuantity);
    } else {
      _saveToLocalStorage();
    }
  };

  // حذف آیتم (منطق هیبریدی)
  const removeItem = async (variantId: number) => {
    items.value = items.value.filter((item) => item.variantId !== variantId);
    if (authStore.isLoggedIn) {
      await _removeItemFromDb(variantId);
    } else {
      _saveToLocalStorage();
    }
  };

  // سینک کردن سبد لوکال با دیتابیس (هنگام لاگین)
  const syncOnLogin = async () => {
    if (import.meta.server) return;
    loading.value = true;
    try {
      const localItems = _readLocalCart();
      if (localItems.length > 0) {
        const dbCart = await _fetchDbCart();
        // one line per variant, quantities summed, capped at stock (no duplicates)
        for (const line of mergeCartLines(dbCart, localItems)) {
          await _upsertItemInDb(line.variantId, line.quantity);
        }
      }
      items.value = await _fetchDbCart();
      localStorage.removeItem(LOCAL_STORAGE_KEY);
      hydrated.value = true;
      await revalidate({ force: true });
    } catch (error) {
      // guest cart stays in localStorage if the merge failed
      console.error("Error syncing cart on login:", error);
      items.value = await _fetchDbCart();
    } finally {
      loading.value = false;
    }
  };

  // پاک کردن سبد خرید (هنگام لاگ اوت)
  const clearOnLogout = () => {
    if (import.meta.server) return;
    items.value = [];
    localStorage.removeItem(LOCAL_STORAGE_KEY);
  };

  // --- GETTERS ---
  const totalPrice = computed(() => cartTotal(items.value));
  const totalSavings = computed(() => cartSavings(items.value));
  const totalItems = computed(() => cartItemCount(items.value));

  // --- PERSISTENCE ---
  watch(
    items,
    (newItems) => {
      if (import.meta.server) return;
      if (!hydrated.value) return; // ← جلوِ نوشتنِ زودهنگام رو بگیر
      if (!authStore.isLoggedIn) {
        localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(newItems));
      }
    },
    { deep: true }
  );

  return {
    items,
    loading,
    totalPrice,
    totalSavings,
    totalItems,
    initializeCart,
    revalidate,
    addItem,
    updateQuantity,
    removeItem,
    syncOnLogin,
    clearOnLogout,
  };
});
