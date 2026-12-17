import { getCardPrice, type CardVariant } from "./pricing";

export interface SearchProduct {
  id: number;
  title: string;
  product_code: string | null;
  type_id: number | null;
  image_urls: string[] | null;
  created_at: string;
  product_variants: (CardVariant & { id: number })[] | null;
  types: { id: number; typename: string } | null;
}

export function matchesProductSearch(product: Pick<SearchProduct, "title" | "product_code">, search: string) {
  const needle = search.toLowerCase();
  return [product.title, product.product_code].some((value) => value?.toLowerCase().includes(needle));
}

export function searchDestination(text: string, type?: number) {
  const search = text.trim();
  if (!search) return;
  return { path: "/products", query: type === undefined ? { search } : { search, type } };
}

export function suggestionPrice(product: Pick<SearchProduct, "product_variants">) {
  const price = getCardPrice(product.product_variants);
  return {
    price: price?.price ?? 0,
    originalPrice: price?.isDiscounted ? price.originalPrice : null,
    percent: price?.percent ?? 0,
    outOfStock: price?.outOfStock ?? true,
  };
}
