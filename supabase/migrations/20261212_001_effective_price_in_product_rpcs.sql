-- Sort and filter products on the price the customer pays (discounted_price when valid),
-- not on the regular price. Signatures, return shapes, security settings and grants are unchanged.
-- Effective price: CASE WHEN discounted_price > 0 AND discounted_price <= price THEN discounted_price ELSE price END

CREATE OR REPLACE FUNCTION public.get_most_viewed_products(p_limit integer DEFAULT 18)
 RETURNS TABLE(id bigint, title text, image text, price numeric, views bigint, created_at timestamp with time zone)
 LANGUAGE sql
 STABLE
AS $function$
  select
    p.id,
    p.title,
    coalesce(p.image_urls->>0, '') as image,
    (select min(CASE WHEN pv.discounted_price > 0 AND pv.discounted_price <= pv.price THEN pv.discounted_price ELSE pv.price END) from public.product_variants pv where pv.product_id = p.id) as price,
    coalesce(count(dv.id), 0)::bigint as views,
    p.created_at
  from public.products p
  left join public.product_daily_views dv on dv.product_id = p.id
  group by p.id, p.title, p.image_urls, p.created_at
  order by views desc, p.created_at desc
  limit greatest(coalesce(p_limit, 18), 0);
$function$;

CREATE OR REPLACE FUNCTION public.get_products_price_stats(p_type_id bigint DEFAULT NULL::bigint, p_search text DEFAULT NULL::text, p_filters jsonb DEFAULT '{}'::jsonb)
 RETURNS jsonb
 LANGUAGE sql
 STABLE
AS $function$
with matched_variants as (
  select v.product_id, CASE WHEN v.discounted_price > 0 AND v.discounted_price <= v.price THEN v.discounted_price ELSE v.price END as price
  from product_variants v
  where
    (
      p_filters = '{}'::jsonb
      or
      not exists (
        select 1
        from jsonb_each(p_filters) f(key, val)
        where not (
          v.attributes ->> f.key = any (
            select jsonb_array_elements_text(f.val)
          )
        )
      )
    )
),
matched_products as (
  select p.id
  from products p
  where
    (p_type_id is null or p.type_id = p_type_id)
    and (
      p_search is null or p_search = ''
      or p.title ilike ('%' || p_search || '%')
      or p.product_code ilike ('%' || p_search || '%')
    )
    and exists (
      select 1 from matched_variants mv where mv.product_id = p.id
    )
),
prices as (
  select mv.price
  from matched_variants mv
  join matched_products mp on mp.id = mv.product_id
)
select jsonb_build_object(
  'min', coalesce((select min(price) from prices), 0),
  'max', coalesce((select max(price) from prices), 0)
);
$function$;

CREATE OR REPLACE FUNCTION public.get_products_filtered(p_type_id bigint DEFAULT NULL::bigint, p_search text DEFAULT NULL::text, p_filters jsonb DEFAULT '{}'::jsonb, p_min_price numeric DEFAULT NULL::numeric, p_max_price numeric DEFAULT NULL::numeric, p_sort text DEFAULT 'newest'::text, p_limit integer DEFAULT 50, p_offset integer DEFAULT 0)
 RETURNS jsonb
 LANGUAGE sql
 STABLE
AS $function$with matched_variants as (
  select v.*
  from product_variants v
  where
    (p_min_price is null or (CASE WHEN v.discounted_price > 0 AND v.discounted_price <= v.price THEN v.discounted_price ELSE v.price END) >= p_min_price)
    and (p_max_price is null or (CASE WHEN v.discounted_price > 0 AND v.discounted_price <= v.price THEN v.discounted_price ELSE v.price END) <= p_max_price)
    and (
      -- اگر فیلتر ویژگی خالی است، همه variant ها مجازند
      p_filters = '{}'::jsonb
      or
      -- اگر فیلتر داریم: باید برای تک‌تک کلیدها مقدار variant داخل لیست مقادیر مجاز باشد
      not exists (
        select 1
        from jsonb_each(p_filters) f(key, val)
        where not (
          v.attributes ->> f.key = any (
            select jsonb_array_elements_text(f.val)
          )
        )
      )
    )
),
matched_products as (
  select p.*
  from products p
  where
    (p_type_id is null or p.type_id = p_type_id)
    and (
      p_search is null or p_search = ''
      or p.title ilike ('%' || p_search || '%')
      or p.product_code ilike ('%' || p_search || '%')
    )
    and exists (
      select 1
      from matched_variants mv
      where mv.product_id = p.id
    )
),
product_rows as (
  select
    p.id,
    p.title,
    p.product_code,
    p.type_id,
    p.image_urls,
    p.created_at,
    -- فقط variantهای match شده را برگردان تا min/max قیمت داخل بازه معنی‌دار باشد
    (
select jsonb_agg(
  jsonb_build_object(
    'id', mv.id,
    'price', mv.price,
    'stock_quantity', mv.stock_quantity,
    'attributes', mv.attributes,

    -- ✅ Discount fields
    'discount_percent', mv.discount_percent,
    'discounted_price', mv.discounted_price,

    -- ✅ Home discount pin fields
    'pin_to_home_discount', mv.pin_to_home_discount,
    'pinned_to_home_discount_at', mv.pinned_to_home_discount_at,

    -- ✅ (اختیاری) اگر ستونش وجود دارد
    'created_at', mv.created_at
  )
  order by CASE WHEN mv.discounted_price > 0 AND mv.discounted_price <= mv.price THEN mv.discounted_price ELSE mv.price END asc
)
from matched_variants mv
where mv.product_id = p.id

    ) as product_variants,
    (
      select min(CASE WHEN mv.discounted_price > 0 AND mv.discounted_price <= mv.price THEN mv.discounted_price ELSE mv.price END) from matched_variants mv where mv.product_id = p.id
    ) as min_price
  from matched_products p
)
select jsonb_build_object(
  'products',
  (
    select jsonb_agg(to_jsonb(pr) order by
      case when p_sort = 'newest' then pr.created_at end desc nulls last,
      case when p_sort = 'priceAsc' then pr.min_price end asc nulls last,
      case when p_sort = 'priceDesc' then pr.min_price end desc nulls last,
      pr.id desc
    )
    from (
      select * from product_rows
      limit p_limit offset p_offset
    ) pr
  )
);$function$;
