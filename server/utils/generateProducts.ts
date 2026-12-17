import { matchesProductSearch } from "../../utils/productSearch";

const MAX_PRODUCTS = 50;

// همون الگوریتم قدیمی تو، فقط منتقل‌شده روی سرور
export function generateProducts50<T extends { id: number; type_id: number; title: string; product_code: string | null; created_at: string }>(params: { allProducts: T[]; q: string; primaryTypeId: number | null }) {
  const { allProducts, q, primaryTypeId } = params;

  const matchesByType = new Map<number, T[]>();
  const nonMatchesByType = new Map<number, T[]>();
  const allTypeIdsSet = new Set<number>();

  for (const p of allProducts) {
    const tId = p.type_id as number | null;
    if (!tId) continue;

    allTypeIdsSet.add(tId);

    const matches = matchesProductSearch(p, q);
    const map = matches ? matchesByType : nonMatchesByType;

    const arr = map.get(tId) || [];
    arr.push(p);
    map.set(tId, arr);
  }

  const sortByNewest = (arr: T[]) =>
    arr.sort((a, b) => {
      const da = a.created_at ? new Date(a.created_at).getTime() : 0;
      const db = b.created_at ? new Date(b.created_at).getTime() : 0;
      return db - da;
    });

  for (const [, arr] of matchesByType) sortByNewest(arr);
  for (const [, arr] of nonMatchesByType) sortByNewest(arr);

  const list: T[] = [];
  const usedIds = new Set<number>();
  const bucketById = new Map<number, number>();
  let mixed = false;

  const pushFromList = (items: T[] | undefined, bucket: number, typeIdForItems?: number) => {
    if (!items) return;

    for (const p of items) {
      if (list.length >= MAX_PRODUCTS) break;
      if (usedIds.has(p.id)) continue;

      if (primaryTypeId && typeIdForItems && typeIdForItems !== primaryTypeId) {
        mixed = true;
      }

      list.push(p);
      usedIds.add(p.id);
      bucketById.set(p.id, bucket);
    }
  };

  const matchesTypeIds = Array.from(matchesByType.keys());
  const allTypeIds = Array.from(allTypeIdsSet);

  if (primaryTypeId) {
    // 1) مچ‌های دسته انتخاب‌شده
    pushFromList(matchesByType.get(primaryTypeId), 1, primaryTypeId);

    // 2) مچ‌ها در بقیه دسته‌هایی که مچ دارند
    const otherMatchedTypeIds = matchesTypeIds.filter((tid) => tid !== primaryTypeId);
    for (const tid of otherMatchedTypeIds) {
      if (list.length >= MAX_PRODUCTS) break;
      pushFromList(matchesByType.get(tid), 2, tid);
    }

    // 3) غیرمچ‌های دسته انتخاب‌شده
    if (list.length < MAX_PRODUCTS) {
      pushFromList(nonMatchesByType.get(primaryTypeId), 3, primaryTypeId);
    }

    // 4) غیرمچ‌های بقیه دسته‌هایی که مچ داشتند
    if (list.length < MAX_PRODUCTS) {
      for (const tid of otherMatchedTypeIds) {
        if (list.length >= MAX_PRODUCTS) break;
        pushFromList(nonMatchesByType.get(tid), 4, tid);
      }
    }

    // 5) دسته‌هایی که هیچ مچ نداشتند
    if (list.length < MAX_PRODUCTS) {
      const remainingTypeIds = allTypeIds.filter((tid) => tid !== primaryTypeId && !matchesByType.has(tid));
      for (const tid of remainingTypeIds) {
        if (list.length >= MAX_PRODUCTS) break;
        pushFromList(nonMatchesByType.get(tid), 5, tid);
      }
    }
  } else {
    // سرچ بدون type
    // 1) مچ‌ها در همه دسته‌ها
    for (const tid of matchesTypeIds) {
      if (list.length >= MAX_PRODUCTS) break;
      pushFromList(matchesByType.get(tid), 1, tid);
    }

    // 2) غیرمچ‌های همان دسته‌هایی که مچ داشتند
    if (list.length < MAX_PRODUCTS) {
      for (const tid of matchesTypeIds) {
        if (list.length >= MAX_PRODUCTS) break;
        pushFromList(nonMatchesByType.get(tid), 2, tid);
      }
    }

    // 3) دسته‌هایی که هیچ مچ نداشتند
    if (list.length < MAX_PRODUCTS) {
      const remainingTypeIds = allTypeIds.filter((tid) => !matchesByType.has(tid));
      for (const tid of remainingTypeIds) {
        if (list.length >= MAX_PRODUCTS) break;
        pushFromList(nonMatchesByType.get(tid), 3, tid);
      }
    }

    const typeSet = new Set<number>();
    for (const p of list) {
      if (p.type_id) typeSet.add(p.type_id);
    }
    mixed = typeSet.size > 1;
  }

  return { list, mixed, bucketById };
}
