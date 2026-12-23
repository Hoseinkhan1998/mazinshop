<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useDisplay } from "vuetify";
import ListingFilterFields from "~/components/listing/FilterFields.vue";
import type { Product } from "~/types/Product";
import { useTypesStore } from "~/stores/types";
import { useListingResource } from "~/composables/useListingResource";
import { formatNumber, formatToman } from "~/utils/format";
import { getStaggerDelayMs } from "~/utils/motion";
import { matchesProductSearch } from "~/utils/productSearch";
import { buildCanonicalUrl } from "~/utils/seo";
import {
  changeListingCategory, emptyRefinements, listingDraft, listingQuery, listingStatsQuery, parseListingQuery, resolvePriceBounds, setAttributeFilter,
  supportsAttributes, validatePriceRange, type ListingDraft, type ListingRefinements, type ListingSort,
} from "~/utils/productListing";

definePageMeta({ ownContainer: true });

useSeoMeta({
  title: "محصولات | مزین شاپ",
  description: "مرور و فیلتر لوازم و متریال دکوراسیون خانه در فروشگاه اینترنتی مزین شاپ.",
  ogTitle: "محصولات | مزین شاپ",
  ogDescription: "مرور و فیلتر لوازم و متریال دکوراسیون خانه در فروشگاه اینترنتی مزین شاپ.",
  ogUrl: buildCanonicalUrl("/products"),
  ogType: "website",
});
useHead({
  link: [{ rel: "canonical", href: buildCanonicalUrl("/products") }],
});

type ListingResult = { products: Product[] };
type PriceStats = { min: number; max: number };

const route = useRoute();
const router = useRouter();
const typesStore = useTypesStore();
const { lgAndUp } = useDisplay();
const applied = computed(() => parseListingQuery(route.query));
const currentType = computed(() => typesStore.types.find(type => type.id === applied.value.type));
const showAttributes = computed(() => supportsAttributes(applied.value));
const typeNames = computed(() => new Map(typesStore.types.map(type => [type.id, type.typename])));
const heading = computed(() => {
  const { search, discounted, type } = applied.value;
  if (search) return discounted ? "جست‌وجو در تخفیف‌ها" : "نتایج جست‌وجو";
  if (discounted) return "محصولات تخفیف‌دار";
  return currentType.value?.typename ?? (type === undefined ? "همهٔ محصولات" : "محصولات دسته");
});
const contextDescription = computed(() => {
  const { search, discounted, type } = applied.value;
  if (search) return currentType.value ? `«${search}» با اولویت ${currentType.value.typename}` : `«${search}»`;
  if (discounted && currentType.value) return currentType.value.typename;
  if (type !== undefined && !currentType.value) return `دستهٔ ${formatNumber(type)}`;
  return "";
});

const { data: result, status: listingStatus, load: loadProducts } = useListingResource<ListingResult>((key, signal) =>
  $fetch("/api/products", { query: { ...JSON.parse(key), limit: "50", offset: "0" }, signal, retry: 0 }),
);
const { data: stats, status: statsStatus, load: loadStats } = useListingResource<PriceStats>((key, signal) =>
  $fetch("/api/products/stats", { query: JSON.parse(key), signal, retry: 0 }),
);
const { data: options, status: optionsStatus, load: loadOptions } = useListingResource((key, signal) =>
  typesStore.fetchOptionsForType(Number(key), { signal, throwOnError: true }),
);

const productsKey = computed(() => route.path === "/products" ? JSON.stringify(listingQuery(applied.value)) : null);
const statsKey = computed(() => {
  const query = listingStatsQuery(applied.value);
  return route.path === "/products" && query !== null ? JSON.stringify(query) : null;
});
const optionsKey = computed(() => route.path === "/products" && showAttributes.value ? String(applied.value.type) : null);
const products = computed(() => result.value?.products ?? []);
const loading = computed(() => listingStatus.value === "idle" || listingStatus.value === "loading");
const noMatches = computed(() => Boolean(applied.value.search) && products.value.length > 0
  && !products.value.some(product => matchesProductSearch(product, applied.value.search)));
const attributes = computed(() => (currentType.value?.attributes ?? []).filter(attr => options.value?.[attr.id]?.length));
const priceHint = computed(() => {
  if (applied.value.discounted) return "بازهٔ پیشنهادی برای تخفیف‌ها در دسترس نیست. می‌توانید قیمت دلخواه را وارد کنید.";
  if (statsStatus.value === "error") return "بازهٔ قیمت دریافت نشد. وارد کردن قیمت همچنان ممکن است.";
  if (statsStatus.value === "loading") return "در حال دریافت بازهٔ قیمت…";
  const range = stats.value;
  if (!range || !Number.isFinite(range.min) || !Number.isFinite(range.max) || range.min < 0 || range.max <= 0 || range.min > range.max) {
    return "بازه‌ای برای پیشنهاد در دسترس نیست.";
  }
  return `بازهٔ قیمت این نما از ${formatNumber(range.min)} تا ${formatToman(range.max)}`;
});
const priceBounds = computed(() => resolvePriceBounds(stats.value, products.value));
const chips = computed(() => {
  const state = applied.value;
  const discountedChip = state.discounted
    ? [{ key: "discounted", label: "فقط تخفیف‌دار", remove: () => apply({ discounted: false }) }]
    : [];
  const prices = (["minPrice", "maxPrice"] as const).flatMap(key => state[key] === undefined ? [] : [{
    key,
    label: `${key === "minPrice" ? "از" : "تا"} ${formatToman(state[key])}`,
    remove: () => apply({ [key]: undefined }),
  }]);
  const values = Object.entries(state.filters).flatMap(([name, choices]) => choices.map(value => ({
    key: JSON.stringify([name, value]),
    label: `${name}، ${value}`,
    remove: () => apply({ filters: setAttributeFilter(applied.value.filters, name, value, false) }),
  })));
  return [...discountedChip, ...prices, ...values];
});
const activeRefinementCount = computed(() => chips.value.length + (applied.value.sort !== "newest" ? 1 : 0));
const hasRefinements = computed(() => chips.value.length > 0 || applied.value.sort !== "newest");
const desktopSortOptions: { value: ListingSort; label: string }[] = [
  { value: "newest", label: "جدیدترین" },
  { value: "priceAsc", label: "ارزان‌ترین" },
  { value: "priceDesc", label: "گران‌ترین" },
];
const hasContext = computed(() => Boolean(applied.value.search || applied.value.discounted || applied.value.type));
const summary = computed(() => {
  if (loading.value) return "در حال دریافت محصولات…";
  if (listingStatus.value === "error") return "دریافت فهرست محصولات انجام نشد.";
  return `${formatNumber(products.value.length)} محصول نمایش داده شده`;
});

const desktopDraft = ref(listingDraft(applied.value));
const modalDraft = ref(listingDraft(applied.value));
const desktopPrices = computed(() => validatePriceRange(desktopDraft.value.min, desktopDraft.value.max));
const modalPrices = computed(() => validatePriceRange(modalDraft.value.min, modalDraft.value.max));
const filtersOpen = ref(false);
const filterTrigger = ref<HTMLButtonElement>();
const pageHeading = ref<HTMLElement>();
const filterFields = computed(() => ({
  priceHint: priceHint.value,
  priceBounds: priceBounds.value,
  statsFailed: statsStatus.value === "error",
  showAttributes: showAttributes.value,
  attributes: attributes.value,
  options: options.value ?? {},
  optionsStatus: optionsStatus.value,
}));

function apply(refinements: Partial<ListingRefinements>) {
  const query = listingQuery({ ...applied.value, ...refinements });
  if (JSON.stringify(query) !== productsKey.value) void router.push({ path: "/products", query });
}

function commitDraft(draft: ListingDraft) {
  const { error, minPrice, maxPrice } = validatePriceRange(draft.min, draft.max);
  if (error) return;
  apply({ sort: draft.sort, filters: draft.filters, minPrice, maxPrice, discounted: draft.discounted });
}

function clearAllFilters() {
  apply({ ...emptyRefinements(), discounted: false });
}

function openFilters() {
  modalDraft.value = listingDraft(applied.value);
  filtersOpen.value = true;
}

function applyModal() {
  if (modalPrices.value.error) return;
  commitDraft(modalDraft.value);
  filtersOpen.value = false;
}

function restoreFilterFocus() {
  if (route.path !== "/products") return;
  if (filterTrigger.value?.offsetWidth) filterTrigger.value.focus();
  else pageHeading.value?.focus();
}

function categoryLink(type?: number) {
  return { path: "/products", query: listingQuery(changeListingCategory(applied.value, type)) };
}

function ensureActiveCategoryVisible() {
  const link = document.querySelector<HTMLElement>("[data-listing-categories] [aria-current='page']");
  const rail = link?.parentElement;
  if (!link || !rail) return;
  const category = link.getBoundingClientRect();
  const bounds = rail.getBoundingClientRect();
  if (category.left < bounds.left || category.right > bounds.right) {
    link.scrollIntoView({ block: "nearest", inline: "nearest" });
  }
}

function normalizeUrl() {
  if (route.path !== "/products") return;
  const query = listingQuery(applied.value);
  const keys = ["type", "search", "discounted", "sort", "minPrice", "maxPrice", "filters"];
  if (keys.every(key => route.query[key] === query[key])) return;
  const unrelated = Object.fromEntries(Object.entries(route.query).filter(([key]) => !keys.includes(key)));
  void router.replace({ path: "/products", query: { ...unrelated, ...query }, hash: route.hash });
}

watch(productsKey, () => { desktopDraft.value = listingDraft(applied.value); });
watch(lgAndUp, (wide) => { if (wide) filtersOpen.value = false; });
onMounted(() => {
  // Start with the applied URL and deduplicate equivalent parameters, including normalization.
  watch(productsKey, key => void loadProducts(key), { immediate: true, flush: "sync" });
  watch(statsKey, key => void loadStats(key), { immediate: true, flush: "sync" });
  watch(optionsKey, key => void loadOptions(key), { immediate: true, flush: "sync" });
  watch(() => route.fullPath, () => {
    filtersOpen.value = false;
    normalizeUrl();
  }, { immediate: true });
  watch(currentType, ensureActiveCategoryVisible, { flush: "post" });
  ensureActiveCategoryVisible();
});
onBeforeUnmount(() => {
  void loadProducts(null);
  void loadStats(null);
  void loadOptions(null);
});
</script>

<template>
  <div class="page-container">
    <div v-reveal class="mb-4">
      <h1 ref="pageHeading" class="page-title wrap-anywhere text-brand-900 focus-visible:outline-2 focus-visible:outline-primary" tabindex="-1">{{ heading }}</h1>
      <p v-if="contextDescription" class="mt-1 wrap-anywhere text-sm text-stone-700">{{ contextDescription }}</p>
    </div>

    <nav data-listing-categories aria-label="دسته‌بندی محصولات" class="category-rail -mx-1 mb-4 flex min-w-0 gap-2 overflow-x-auto px-1 pb-2">
      <NuxtLink
        v-for="category in [{ id: undefined, typename: 'همهٔ دسته‌ها' }, ...typesStore.types]"
        :key="category.id ?? 'all'"
        :to="categoryLink(category.id)"
        :aria-current="applied.type === category.id ? 'page' : undefined"
        class="listing-chip shrink-0"
        :class="applied.type === category.id ? 'border-brand-600 bg-brand-100 font-bold text-brand-900' : 'border-brand-200 bg-white text-stone-700'">
        {{ category.typename }}
      </NuxtLink>
    </nav>

    <div class="grid min-w-0 gap-5 lg:grid-cols-[minmax(18rem,19.5rem)_minmax(0,1fr)] lg:gap-6 xl:grid-cols-[minmax(18.5rem,20rem)_minmax(0,1fr)]">
      <aside class="listing-sidebar hidden self-start overflow-y-auto overscroll-contain rounded-[20px] border border-brand-200/80 bg-brand-50/90 p-5 shadow-resting lg:sticky lg:block" aria-label="فیلترهای محصولات">
        <div class="mb-4 flex items-center justify-between gap-2 border-b border-brand-200/80 pb-3">
          <div class="flex items-center gap-2">
            <h2 class="text-base font-bold text-brand-900">فیلتر و مرتب‌سازی</h2>
            <span
              v-if="activeRefinementCount > 0"
              class="rounded-full bg-brand-200 px-2 py-0.5 text-xs font-bold text-brand-900 tabular-nums">
              {{ formatNumber(activeRefinementCount) }}
            </span>
          </div>
          <button
            v-if="hasRefinements"
            type="button"
            class="min-h-11 rounded-control px-2 text-xs font-bold text-primary underline underline-offset-4 hover:bg-brand-100 focus-visible:outline-2 focus-visible:outline-primary"
            @click="clearAllFilters">
            پاک‌سازی
          </button>
        </div>
        <ListingFilterFields
          v-model="desktopDraft"
          v-bind="filterFields"
          hide-sort
          :price-error="desktopPrices.error"
          @commit="commitDraft"
          @retry-stats="loadStats(statsKey, true)"
          @retry-options="loadOptions(optionsKey, true)" />
      </aside>

      <section class="min-w-0" aria-labelledby="listed-products">
        <h2 id="listed-products" class="sr-only">محصولات نمایش داده شده</h2>
        <div class="mb-4 flex min-h-11 flex-wrap items-center justify-between gap-3">
          <button ref="filterTrigger" type="button" class="listing-chip listing-trigger press-scale gap-2 border-brand-300 bg-brand-50 font-bold text-brand-900" aria-haspopup="dialog" :aria-expanded="filtersOpen" @click="openFilters">
            <v-icon icon="mdi-tune-variant" size="20" aria-hidden="true" />
            <span>فیلتر و مرتب‌سازی</span>
            <span v-if="activeRefinementCount" class="rounded-full bg-brand-200 px-2 py-0.5 text-xs font-bold tabular-nums">{{ formatNumber(activeRefinementCount) }}</span>
          </button>

          <!-- Desktop quick Sort bar -->
          <div class="hidden items-center gap-2 lg:flex" role="radiogroup" aria-label="مرتب‌سازی محصولات">
            <span class="text-xs font-bold text-stone-600">مرتب‌سازی:</span>
            <div class="flex items-center gap-1 rounded-full border border-brand-200 bg-brand-50 p-1">
              <button
                v-for="opt in desktopSortOptions"
                :key="opt.value"
                type="button"
                role="radio"
                :aria-checked="applied.sort === opt.value"
                class="min-h-11 rounded-full px-3.5 text-xs font-bold cursor-pointer transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-primary motion-reduce:transition-none"
                :class="applied.sort === opt.value ? 'bg-brand-900 text-[#fff] shadow-resting' : 'text-stone-700 hover:text-brand-900'"
                @click="apply({ sort: opt.value })">
                {{ opt.label }}
              </button>
            </div>
          </div>

          <p role="status" aria-live="polite" class="text-sm font-medium text-stone-700 tabular-nums">{{ summary }}</p>
        </div>

        <TransitionGroup
          v-if="hasRefinements"
          tag="div"
          name="chip-fade"
          class="mb-4 flex flex-wrap items-center gap-2"
          aria-label="فیلترهای اعمال‌شده">
          <button v-for="chip in chips" :key="chip.key" type="button" :aria-label="'حذف فیلتر ' + chip.label" class="listing-chip press-scale gap-1 border-brand-300 bg-brand-50 text-brand-900" @click="chip.remove">
            <span class="wrap-anywhere">{{ chip.label }}</span>
            <v-icon icon="mdi-close" class="shrink-0" size="18" aria-hidden="true" />
          </button>
          <button key="clear-all" type="button" class="listing-chip press-scale border-transparent text-primary underline underline-offset-4" @click="clearAllFilters">پاک‌کردن همه</button>
        </TransitionGroup>

        <p v-if="noMatches && !loading" class="mb-3 rounded-input border border-brand-200 bg-brand-50 px-3 py-2 text-sm text-stone-700">محصولی مطابق جست‌وجوی شما پیدا نشد. پیشنهادهای فروشگاه در ادامه نمایش داده شده‌اند.</p>

        <div v-if="loading || products.length" class="listing-grid grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4" :aria-busy="loading">
          <template v-if="loading">
            <ProductCardSkeleton v-for="item in 8" :key="item" :with-category="!applied.type || Boolean(applied.search)" />
          </template>
          <template v-else>
            <div
              v-for="(product, index) in products"
              :key="product.id"
              v-reveal="{ delay: getStaggerDelayMs(index, 45, 270) }"
              class="h-full">
              <ProductCard
                :product="product"
                :priority="index < 4 ? 'high' : 'auto'"
                :category-name="!applied.type || applied.search ? typeNames.get(product.type_id) : undefined"
                :recommendation="Boolean(applied.search) && !matchesProductSearch(product, applied.search)" />
            </div>
          </template>
        </div>
        <UiEmptyState v-else-if="listingStatus === 'error'" title="محصولات بارگذاری نشدند" description="لطفاً دوباره تلاش کنید." icon="mdi-alert-circle-outline" action-label="تلاش دوباره" @action="loadProducts(productsKey, true)" />
        <UiEmptyState v-else-if="chips.length" title="محصولی با این فیلترها پیدا نشد" description="می‌توانید فیلترها را بردارید و همین نما را دوباره بررسی کنید." action-label="پاک‌کردن فیلترها" @action="clearAllFilters" />
        <UiEmptyState v-else-if="hasContext" title="در این نما محصولی پیدا نشد" action-label="دیدن همهٔ محصولات" action-to="/products" />
        <UiEmptyState v-else title="هنوز محصولی برای نمایش وجود ندارد" action-label="به‌روزرسانی فهرست" @action="loadProducts(productsKey, true)" />
      </section>
    </div>

    <UiResponsiveDialog
      v-model="filtersOpen"
      title="فیلتر و مرتب‌سازی"
      :max-width="520"
      @after-leave="restoreFilterFocus">
      <ListingFilterFields
        v-if="filtersOpen"
        v-model="modalDraft"
        v-bind="filterFields"
        :price-error="modalPrices.error"
        @retry-stats="loadStats(statsKey, true)"
        @retry-options="loadOptions(optionsKey, true)" />
      <template #actions>
        <v-btn variant="text" height="44" class="me-auto" @click="modalDraft = listingDraft({ ...emptyRefinements(), discounted: false })">پاک‌کردن</v-btn>
        <v-btn variant="text" height="44" @click="filtersOpen = false">انصراف</v-btn>
        <v-btn color="primary" variant="flat" height="44" :disabled="Boolean(modalPrices.error)" @click="applyModal">اعمال</v-btn>
      </template>
    </UiResponsiveDialog>
  </div>
</template>

<style scoped>
.listing-sidebar {
  top: calc(var(--header-height) + 1rem);
  max-height: calc(100dvh - var(--header-height) - 2rem);
  scrollbar-gutter: stable;
}
.listing-chip {
  display: inline-flex;
  min-height: 44px;
  min-width: 44px;
  align-items: center;
  border-width: 1px;
  border-radius: var(--radius-control);
  padding-inline: 0.75rem;
  font-size: 0.875rem;
  text-align: start;
}
.listing-chip:hover {
  background: var(--color-brand-100);
}
.listing-chip:focus-visible {
  outline: 2px solid var(--color-brand-600);
  outline-offset: -2px;
}
.chip-fade-enter-active,
.chip-fade-leave-active {
  transition: opacity 200ms ease, transform 200ms ease;
}
.chip-fade-enter-from,
.chip-fade-leave-to {
  opacity: 0;
  transform: translate3d(0, 4px, 0);
}
@media (prefers-reduced-motion: reduce) {
  .chip-fade-enter-active,
  .chip-fade-leave-active {
    transition: none;
  }
}
.category-rail {
  scrollbar-width: none;
  -ms-overflow-style: none;
  mask-image: linear-gradient(to right, transparent, black 1.25rem, black 100%);
  -webkit-mask-image: linear-gradient(to right, transparent, black 1.25rem, black 100%);
}
.category-rail::-webkit-scrollbar {
  display: none;
}
.category-rail .listing-chip {
  max-width: min(18rem, 80vw);
  overflow-wrap: anywhere;
}
@media (min-width: 1024px) {
  .listing-trigger {
    display: none;
  }
}
@media (min-width: 1440px) {
  .listing-grid {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
}
</style>
