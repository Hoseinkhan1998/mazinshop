import { getQuery, createError } from "h3";
import { getAdminClient } from "~/server/utils/supabaseAdmin";
import { parseSuggestionQuery, productSearchFilter } from "~/server/utils/searchFilter";

export default defineEventHandler(async (event) => {
  const query = getQuery(event);
  const input = parseSuggestionQuery(query.q, query.limit);
  if (!input) throw createError({ statusCode: 400, message: "درخواست جست‌وجو معتبر نیست." });
  if (input.q.length < 2) return { products: [] };

  const { data, error } = await getAdminClient()
    .from("products")
    .select("id,title,product_code,type_id,image_urls,created_at,product_variants(id,price,discounted_price,discount_percent,stock_quantity),types(id,typename)")
    .or(productSearchFilter(input.q))
    .order("created_at", { ascending: false })
    .limit(input.limit);

  if (error) throw createError({ statusCode: 500, message: "جست‌وجوی محصولات انجام نشد." });
  return { products: data ?? [] };
});
