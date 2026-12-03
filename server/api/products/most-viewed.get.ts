import { getQuery, createError } from "h3";
import { getAdminClient } from "~/server/utils/supabaseAdmin";
import { getCardPrice } from "~/utils/pricing";

export default defineEventHandler(async (event) => {
  const query = getQuery(event);
  const limit = Math.min(parseInt((query.limit as string) || "10", 10) || 10, 30);

  const admin = getAdminClient();

  const { data, error } = await admin.rpc("get_most_viewed_products", {
    p_limit: limit,
  });

  if (error) {
    console.error("get_most_viewed_products error:", error);
    throw createError({ statusCode: 500, statusMessage: "خطا در دریافت پربازدیدترین‌ها" });
  }

  // the RPC returns only the lowest regular price; replace it with the shared effective card price
  const rows = (data || []) as any[];
  const ids = rows.map((r) => r.id);
  const { data: variants } = ids.length ? await admin.from("product_variants").select("product_id,price,discounted_price,discount_percent,stock_quantity").in("product_id", ids) : { data: [] as any[] };

  const products = rows.map((r) => {
    const card = getCardPrice((variants || []).filter((v: any) => v.product_id === r.id));
    return card ? { ...r, price: card.price, originalPrice: card.originalPrice, discountPercent: card.percent, outOfStock: card.outOfStock } : r;
  });
  return { products };
});
