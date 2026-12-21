<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { useProductStore } from "~/stores/products";
import { useTypesStore } from "~/stores/types";
import type { Product } from "~/types/Product";

const props = defineProps<{
  product: Product;
}>();

const productStore = useProductStore();
const typesStore = useTypesStore();
const loadingSimilar = ref(false);

const SIMILAR_MAX = 12;

const normalizeTitle = (s: string) =>
  (s || "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim();

const tokenizeFa = (s: string) => {
  const raw = normalizeTitle(s).split(" ");
  const stop = new Set(["و", "یا", "برای", "به", "از", "در", "با", "مدل", "جدید"]);
  return raw.filter((t) => t.length >= 2 && !stop.has(t));
};

const titleSimilarityScore = (a: string, b: string) => {
  const ta = new Set(tokenizeFa(a));
  const tb = tokenizeFa(b);
  let score = 0;
  for (const t of tb) if (ta.has(t)) score++;
  const na = normalizeTitle(a);
  const nb = normalizeTitle(b);
  if (na && nb && (na.includes(nb) || nb.includes(na))) score += 2;
  return score;
};

const categoryNameMap = computed(() => {
  const map = new Map<number, string>();
  for (const t of typesStore.types || []) {
    if (t?.id != null && t.typename) map.set(Number(t.id), t.typename);
  }
  return map;
});

const similarProducts = computed<Product[]>(() => {
  const current = props.product;
  if (!current) return [];

  const currentId = Number(current.id);
  const primaryTypeId = Number(current.type_id);
  const currentTitle = String(current.title || "");

  const all = productStore.products || [];
  if (!all.length || !primaryTypeId) return [];

  const matchesByType = new Map<number, { p: Product; score: number }[]>();
  const nonMatchesByType = new Map<number, Product[]>();
  const allTypeIdsSet = new Set<number>();

  for (const p of all) {
    if (!p?.id || Number(p.id) === currentId) continue;
    if (!p.type_id) continue;

    const tId = Number(p.type_id);
    allTypeIdsSet.add(tId);

    const score = titleSimilarityScore(currentTitle, p.title);
    if (score > 0) {
      const arr = matchesByType.get(tId) || [];
      arr.push({ p, score });
      matchesByType.set(tId, arr);
    } else {
      const arr = nonMatchesByType.get(tId) || [];
      arr.push(p);
      nonMatchesByType.set(tId, arr);
    }
  }

  const getTime = (item: Product) => (item.created_at ? new Date(item.created_at).getTime() : 0);

  for (const arr of matchesByType.values()) {
    arr.sort((a, b) => b.score - a.score || getTime(b.p) - getTime(a.p));
  }
  for (const arr of nonMatchesByType.values()) {
    arr.sort((a, b) => getTime(b) - getTime(a));
  }

  const list: Product[] = [];
  const used = new Set<number>();

  const pushProducts = (items: Product[] | undefined) => {
    if (!items) return;
    for (const p of items) {
      if (list.length >= SIMILAR_MAX) break;
      if (used.has(p.id)) continue;
      list.push(p);
      used.add(p.id);
    }
  };

  const pushMatched = (items: { p: Product; score: number }[] | undefined) => {
    if (!items) return;
    for (const it of items) {
      if (list.length >= SIMILAR_MAX) break;
      if (used.has(it.p.id)) continue;
      list.push(it.p);
      used.add(it.p.id);
    }
  };

  pushMatched(matchesByType.get(primaryTypeId));
  const otherMatchedTypeIds = Array.from(matchesByType.keys()).filter((tid) => tid !== primaryTypeId);
  for (const tid of otherMatchedTypeIds) pushMatched(matchesByType.get(tid));
  pushProducts(nonMatchesByType.get(primaryTypeId));
  for (const tid of otherMatchedTypeIds) pushProducts(nonMatchesByType.get(tid));
  const remainingTypeIds = Array.from(allTypeIdsSet).filter((tid) => tid !== primaryTypeId && !matchesByType.has(tid));
  for (const tid of remainingTypeIds) pushProducts(nonMatchesByType.get(tid));

  return list;
});

onMounted(async () => {
  // Reuse already-loaded catalog from the layout store; only fetch when empty.
  if (productStore.products.length === 0) {
    loadingSimilar.value = true;
    try {
      await productStore.fetchProducts();
    } catch (error) {
      console.error("Error loading similar products:", error);
    } finally {
      loadingSimilar.value = false;
    }
  }
});
</script>

<template>
  <section
    v-if="loadingSimilar || similarProducts.length > 0"
    aria-labelledby="similar-products-heading"
    class="mt-10 border-t border-brand-200/70 pt-8">
    <div v-reveal class="mb-4 flex items-center gap-2">
      <v-icon icon="mdi-sparkles" color="primary" size="24" aria-hidden="true" />
      <h2 id="similar-products-heading" class="section-title text-stone-800">محصولات مشابه</h2>
    </div>

    <div
      v-if="loadingSimilar"
      class="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4 md:gap-4"
      aria-busy="true"
      aria-label="در حال بارگذاری محصولات مشابه">
      <ProductCardSkeleton v-for="n in 4" :key="n" with-category />
    </div>

    <v-slide-group
      v-else
      :show-arrows="$vuetify.display.smAndUp"
      class="similar-slide-group py-3">
      <v-slide-group-item v-for="p in similarProducts" :key="p.id">
        <div class="w-44 shrink-0 sm:w-52 md:w-56 lg:w-60 me-3 sm:me-4 py-2">
          <ProductCard
            :product="p"
            :category-name="p.type_id ? categoryNameMap.get(Number(p.type_id)) : undefined" />
        </div>
      </v-slide-group-item>
    </v-slide-group>
  </section>
</template>

<style scoped>
.similar-slide-group :deep(.v-slide-group__prev),
.similar-slide-group :deep(.v-slide-group__next) {
  min-width: 44px;
  min-height: 44px;
  flex-basis: 44px;
}
</style>
