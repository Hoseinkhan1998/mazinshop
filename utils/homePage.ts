// Pure helpers for the homepage hero slides, discounted product mapping,
// and safe image fallbacks. No Nuxt imports so every function is unit-testable.

import { formatNumber } from "./format";

export const HERO_DEFAULT_IMAGE = "/images/hero-default.jpg";
export const TYPE_DEFAULT_IMAGE = "/images/type-default.jpg";
export const LOW_STOCK_THRESHOLD = 6;

const DEFAULT_HERO_TITLE = "گلچینی از بهترین اکسسوری و مبلمان";
const DEFAULT_HERO_SUBTITLE = "ما در مزین شاپ، زیبایی را به خانه شما می‌آوریم. تجربه‌ای مدرن با محصولاتی خاص و منتخب.";
const DEFAULT_TYPE_SUBTITLE = "تجربه‌ای مدرن با محصولاتی که برای سلیقه خاص شما انتخاب شده‌اند.";

export interface HomeTypeItem {
  id: number;
  typename?: string | null;
  image_url?: string | null;
  show_on_home?: boolean | null;
  hero_image_url?: string | null;
  hero_title?: string | null;
  hero_subtitle?: string | null;
}

export interface HomeProductRef {
  type_id?: number | null;
}

export interface HeroSlide {
  id: number | null;
  image: string;
  title: string;
  subtitle: string;
  ctaTo: string;
}

export interface HomeDiscountApiItem {
  id: number;
  variant_id: number;
  title: string;
  image?: string | null;
  oldPrice: number;
  newPrice: number;
  discountPercent: number;
  fireicon?: boolean;
  inventoryno: number;
  type_id?: number | null;
}

export interface HomeDiscountCardModel {
  product: {
    id: number;
    title: string;
    image_urls: string[];
    product_variants: {
      id: number;
      price: number;
      discounted_price: number;
      discount_percent: number;
      stock_quantity: number;
    }[];
  };
  lowStockText?: string;
}

export function resolveSafeImage(
  url: string | null | undefined,
  fallback: string = TYPE_DEFAULT_IMAGE,
  failedUrls?: Set<string> | null,
): string {
  const trimmed = typeof url === "string" ? url.trim() : "";
  if (!trimmed) return fallback;
  if (failedUrls && failedUrls.has(trimmed)) return fallback;
  return trimmed;
}

export function resolveHeroSlides(
  types: HomeTypeItem[] | null | undefined,
  products: HomeProductRef[] | null | undefined,
  failedUrls?: Set<string> | null,
): HeroSlide[] {
  const allTypes = Array.isArray(types) ? types : [];
  const allProducts = Array.isArray(products) ? products : [];
  const hasProducts = (typeId: number) =>
    allProducts.length === 0 || allProducts.some((p) => Number(p?.type_id) === Number(typeId));

  const toSlide = (t: HomeTypeItem): HeroSlide => ({
    id: t.id,
    image: resolveSafeImage(t.hero_image_url, HERO_DEFAULT_IMAGE, failedUrls),
    title: (t.hero_title || "").trim() || (t.typename || "").trim() || "دسته‌بندی منتخب",
    subtitle: (t.hero_subtitle || "").trim() || DEFAULT_TYPE_SUBTITLE,
    ctaTo: `/products?type=${t.id}`,
  });

  const featured = allTypes.filter((t) => Boolean(t.show_on_home) && hasProducts(t.id)).map(toSlide);
  if (featured.length > 0) return featured;

  const firstWithProducts = allTypes.find((t) => hasProducts(t.id));
  if (firstWithProducts) return [toSlide(firstWithProducts)];

  return [
    {
      id: null,
      image: HERO_DEFAULT_IMAGE,
      title: DEFAULT_HERO_TITLE,
      subtitle: DEFAULT_HERO_SUBTITLE,
      ctaTo: "/products",
    },
  ];
}

export function getDiscountLowStockText(inventoryno: number | null | undefined): string | undefined {
  const stock = Number(inventoryno ?? 0);
  if (!Number.isFinite(stock) || stock <= 0 || stock >= LOW_STOCK_THRESHOLD) return undefined;
  return `تنها ${formatNumber(Math.floor(stock))} عدد باقی مانده`;
}

export function mapDiscountItemToProductCard(
  item: HomeDiscountApiItem,
  failedUrls?: Set<string> | null,
): HomeDiscountCardModel {
  const stock = Number.isFinite(Number(item.inventoryno)) && Number(item.inventoryno) > 0 ? Math.floor(Number(item.inventoryno)) : 0;
  const safeImage = resolveSafeImage(item.image, TYPE_DEFAULT_IMAGE, failedUrls);

  return {
    product: {
      id: item.id,
      title: item.title,
      image_urls: [safeImage],
      product_variants: [
        {
          id: item.variant_id,
          price: Number(item.oldPrice),
          discounted_price: Number(item.newPrice),
          discount_percent: Number(item.discountPercent),
          stock_quantity: stock,
        },
      ],
    },
    lowStockText: getDiscountLowStockText(stock),
  };
}

export function pickSpotlightProduct(
  items: HomeDiscountApiItem[] | null | undefined,
): HomeDiscountApiItem | null {
  if (!Array.isArray(items) || items.length === 0) return null;
  const inStock = items.filter((item) => Number(item?.inventoryno ?? 0) > 0);
  if (inStock.length === 0) return null;
  const discounted = inStock.find(
    (item) =>
      Number(item.discountPercent ?? 0) > 0 &&
      Number(item.newPrice ?? 0) > 0 &&
      Number(item.newPrice) < Number(item.oldPrice ?? 0),
  );
  return discounted ?? inStock[0] ?? null;
}

export function getCategoryProductCounts(
  products: HomeProductRef[] | null | undefined,
): Record<number, number> {
  const counts: Record<number, number> = {};
  if (!Array.isArray(products)) return counts;
  for (const product of products) {
    const typeId = Number(product?.type_id);
    if (Number.isFinite(typeId) && typeId > 0) {
      counts[typeId] = (counts[typeId] ?? 0) + 1;
    }
  }
  return counts;
}
