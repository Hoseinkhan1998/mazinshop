// server/api/products.get.ts
import { getQuery, createError } from "h3";
import { generateProducts50 } from "~/server/utils/generateProducts";
import { getAdminClient } from "~/server/utils/supabaseAdmin";
import { getCardPrice, getMinEffectivePrice, variantsInPriceRange, getEffectivePrice } from "~/utils/pricing";

type SortMode = "newest" | "priceAsc" | "priceDesc";

type DbProduct = {
  id: number;
  title: string;
  product_code: string;
  type_id: number;
  image_urls: any;
  created_at: string;
  product_variants: Array<{
    id: number;
    product_id?: number;
    price: number | string;
    stock_quantity?: number;
    attributes?: any;
    discount_percent?: number | string | null;
    discounted_price?: number | string | null;
    pin_to_home_discount?: boolean;
    pinned_to_home_discount_at?: string | null;
    created_at?: string | null;
  }>;
};

// price sorting / filtering / stats use the EFFECTIVE price (discounted_price when valid)
function getMinPrice(p: DbProduct): number {
  return getMinEffectivePrice(Array.isArray(p.product_variants) ? p.product_variants : []);
}

function filterByPriceRange(products: DbProduct[], minP: number | null, maxP: number | null) {
  if (minP == null && maxP == null) return products;
  return products.filter((p) => variantsInPriceRange(Array.isArray(p.product_variants) ? p.product_variants : [], minP, maxP));
}

function calcStats(products: DbProduct[]) {
  let min = Number.POSITIVE_INFINITY;
  let max = 0;

  for (const p of products) {
    const vars = Array.isArray(p.product_variants) ? p.product_variants : [];
    for (const v of vars) {
      const price = getEffectivePrice(v);
      if (!(price > 0)) continue;
      if (price < min) min = price;
      if (price > max) max = price;
    }
  }

  if (!Number.isFinite(min)) min = 0;
  if (max < min) max = min;

  return { min, max };
}

export default defineEventHandler(async (event) => {
  const query = getQuery(event);

  const supabase = getAdminClient();

  const typeRaw = query.type as string | undefined;
  const typeId = typeRaw ? Number(typeRaw) : null;

  const search = ((query.search as string | undefined) || "").trim();
  const hasSearch = search.length > 0; // اگر مثل سرچ قدیمی می‌خوای >=2 بگذاری، همینجا تغییر بده

  const sort = ((query.sort as string | undefined) || "newest") as SortMode;

  const minPrice = query.minPrice != null ? Number(query.minPrice) : null;
  const maxPrice = query.maxPrice != null ? Number(query.maxPrice) : null;

  // filters (فقط برای حالت بدون سرچ استفاده می‌کنیم تا دقیقاً مثل قبل رفتار کند)
  let filters: any = {};
  try {
    const raw = (query.filters as string | undefined) || "";
    filters = raw ? JSON.parse(raw) : {};
  } catch {
    filters = {};
  }

  const limit = Math.min(parseInt((query.limit as string) || "50", 10) || 50, 100);
  const offset = Math.max(parseInt((query.offset as string) || "0", 10) || 0, 0);

  // same rule as the discount badge on the card
  const discountedOnly = query.discounted === "1";
  const onlyDiscounted = (products: DbProduct[]) =>
    discountedOnly
      ? products.filter((p) => {
          const card = getCardPrice(p.product_variants);
          return !!card?.isDiscounted && !card.outOfStock;
        })
      : products;

  // ---------------------------
  // A) حالت سرچ: Generator دقیق قدیمی
  // ---------------------------
  if (hasSearch) {
    // این عدد رو بزرگ می‌گیریم تا “جدیدترین‌ها” رو خوب پوشش بده و الگوریتمت دقیق اجرا بشه
    // اگر دیتاستت خیلی بزرگ شد، می‌تونیم بعداً به RPC/window-function حرفه‌ای‌تر تبدیلش کنیم.
    const BIG_LIMIT = 10000;

    const { data, error } = await supabase
      .from("products")
      .select(
        `
        id,
        title,
        product_code,
        type_id,
        image_urls,
        created_at,
      product_variants (
        id,
        price,
        stock_quantity,
        attributes,
        discount_percent,
        discounted_price,
        pin_to_home_discount,
        pinned_to_home_discount_at,
        created_at
      )

      `
      )
      .order("created_at", { ascending: false })
      .limit(BIG_LIMIT);

    if (error) {
      console.error("products search generator fetch error:", error);
      throw createError({ statusCode: 500, statusMessage: "خطا در دریافت محصولات" });
    }

    const allProducts = (data || []) as DbProduct[];

    const {
      list: generated,
      mixed,
      bucketById,
    } = generateProducts50({
      allProducts,
      q: search,
      primaryTypeId: Number.isFinite(typeId as any) ? (typeId as number) : null,
    });

    // stats باید بر اساس “baseProducts” باشد (مثل قبل) و مستقل از price filter
    const baseStats = calcStats(generated);

    // اعمال price filter (اگر اعمال شده باشد)
    let finalList = filterByPriceRange(onlyDiscounted(generated), Number.isFinite(minPrice as any) ? minPrice : null, Number.isFinite(maxPrice as any) ? maxPrice : null);
    // --- حفظ ترتیب generator + sort قیمت داخل bucketها ---
    const baseOrderRank = new Map<number, number>();
    generated.forEach((p, idx) => baseOrderRank.set(p.id, idx));

    const getBucket = (p: DbProduct) => bucketById.get(p.id) ?? 999;
    const getRank = (p: DbProduct) => baseOrderRank.get(p.id) ?? 999999;

    if (sort === "priceAsc") {
      finalList = [...finalList].sort((a, b) => getBucket(a) - getBucket(b) || getMinPrice(a) - getMinPrice(b) || getRank(a) - getRank(b));
    } else if (sort === "priceDesc") {
      finalList = [...finalList].sort((a, b) => getBucket(a) - getBucket(b) || getMinPrice(b) - getMinPrice(a) || getRank(a) - getRank(b));
    } else {
      // newest: دقیقاً ترتیب generator حفظ شود
      finalList = [...finalList].sort((a, b) => getRank(a) - getRank(b));
    }

    // pagination (اگر بعداً خواستی) — فعلاً با 50تایی generator، offset/limit معنی زیادی نداره
    // ولی برای سازگاری، می‌بریمش روی slice
    const paged = finalList.slice(offset, offset + limit);

    return {
      products: paged,
      mixed,
      stats: baseStats, // مهم: این همون max/min قبل از اعمال فیلتر قیمت است (مثل قبل)
    };
  }

  // ---------------------------
  // B) حالت بدون سرچ: فیلتر دیتابیس (RPC قبلی)
  // ---------------------------
  const { data: rpcData, error: rpcError } = await supabase.rpc("get_products_filtered", {
    p_type_id: Number.isFinite(typeId as any) ? typeId : null,
    p_search: null,
    p_filters: filters,
    p_min_price: Number.isFinite(minPrice as any) ? minPrice : null,
    p_max_price: Number.isFinite(maxPrice as any) ? maxPrice : null,
    p_sort: sort,
    p_limit: discountedOnly ? 100 : limit,
    p_offset: offset,
  });

  if (rpcError) {
    console.error("products filter rpc error:", rpcError);
    throw createError({ statusCode: 500, statusMessage: "خطا در دریافت محصولات" });
  }

  return {
    products: onlyDiscounted((rpcData?.products ?? []) as DbProduct[]),
    mixed: false,
  };
});
