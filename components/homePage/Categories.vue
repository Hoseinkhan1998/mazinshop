<script setup lang="ts">
import { ref, computed, onMounted, nextTick, watch } from "vue";
import { useTypesStore } from "~/stores/types";
import { useProductStore } from "~/stores/products";
import { formatNumber } from "~/utils/format";
import { TYPE_DEFAULT_IMAGE, getCategoryProductCounts } from "~/utils/homePage";

import { Swiper, SwiperSlide } from "swiper/vue";
import { Navigation } from "swiper/modules";
import "swiper/css";
import "swiper/css/navigation";

const typesStore = useTypesStore();
const productStore = useProductStore();

const modules = [Navigation];
const navPrevEl = ref<HTMLElement | null>(null);
const navNextEl = ref<HTMLElement | null>(null);
const categoriesSwiper = ref<any>(null);

const setCategoriesSwiper = (s: any) => {
  categoriesSwiper.value = s;
};

const productCounts = computed(() => getCategoryProductCounts(productStore.products));
const hasProductsLoaded = computed(() => productStore.products.length > 0);

const visibleTypes = computed(() => {
  if (!typesStore.types.length) return [];
  if (!hasProductsLoaded.value) return typesStore.types;
  return typesStore.types.filter((t) => (productCounts.value[t.id] ?? 0) > 0);
});

const useGridLayout = computed(() => visibleTypes.value.length <= 4);

const gridColsClass = computed(() => {
  const count = visibleTypes.value.length;
  if (count <= 1) return "grid-cols-1 max-w-xs mx-auto";
  if (count === 2) return "grid-cols-2 max-w-2xl mx-auto";
  if (count === 3) return "grid-cols-2 sm:grid-cols-3";
  return "grid-cols-2 sm:grid-cols-2 lg:grid-cols-4";
});

const isLoading = computed(() => typesStore.types.length === 0 && typesStore.typesLastFetchedAt === null);

const initNav = async () => {
  await nextTick();
  if (categoriesSwiper.value?.navigation) {
    try {
      categoriesSwiper.value.navigation.init();
      categoriesSwiper.value.navigation.update();
    } catch {}
  }
};

watch(
  () => visibleTypes.value.length,
  () => {
    void initNav();
  }
);

onMounted(() => {
  void initNav();
});

const categorySwiperOptions = {
  slidesPerView: 2.3,
  spaceBetween: 12,
  slidesPerGroup: 2,
  speed: 600,
  grabCursor: true,
  watchOverflow: true,
  preventClicks: true,
  preventClicksPropagation: true,
  navigation: {
    prevEl: null as any,
    nextEl: null as any,
    disabledClass: "opacity-35 pointer-events-none",
  },
  breakpoints: {
    480: { slidesPerView: 3.1, spaceBetween: 16, slidesPerGroup: 2 },
    640: { slidesPerView: 3.5, spaceBetween: 16, slidesPerGroup: 2 },
    1024: { slidesPerView: 5, spaceBetween: 20, slidesPerGroup: 2 },
  },
  onBeforeInit(swiper: any) {
    swiper.params.navigation.prevEl = navPrevEl.value;
    swiper.params.navigation.nextEl = navNextEl.value;
  },
};
</script>

<template>
  <section v-if="isLoading || visibleTypes.length" class="page-container py-8 sm:py-10" aria-labelledby="categories-heading">
    <div v-reveal class="mb-6 flex items-end justify-between gap-3">
      <div>
        <p class="text-xs font-bold text-brand-600">انتخاب بر اساس فضا و نیاز</p>
        <h2 id="categories-heading" class="section-title mt-1 border-s-4 border-brand-400 ps-3 text-stone-800">
          دسته‌بندی‌ها
        </h2>
      </div>

      <!-- Desktop/tablet arrows in header row only when Swiper is active -->
      <div v-if="!useGridLayout" class="hidden sm:flex items-center gap-2">
        <button
          ref="navPrevEl"
          type="button"
          aria-label="دسته قبلی"
          class="press-scale flex h-11 w-11 items-center justify-center rounded-full border border-brand-200 bg-[#fff] text-stone-700 shadow-resting cursor-pointer transition-colors hover:border-brand-400 hover:bg-brand-50 focus-visible:outline-2 focus-visible:outline-primary motion-reduce:transition-none">
          <v-icon icon="mdi-chevron-right" size="22" aria-hidden="true" />
        </button>
        <button
          ref="navNextEl"
          type="button"
          aria-label="دسته بعدی"
          class="press-scale flex h-11 w-11 items-center justify-center rounded-full border border-brand-200 bg-[#fff] text-stone-700 shadow-resting cursor-pointer transition-colors hover:border-brand-400 hover:bg-brand-50 focus-visible:outline-2 focus-visible:outline-primary motion-reduce:transition-none">
          <v-icon icon="mdi-chevron-left" size="22" aria-hidden="true" />
        </button>
      </div>
    </div>

    <!-- Loading skeleton -->
    <div v-if="isLoading" class="grid grid-cols-2 gap-3 sm:grid-cols-2 lg:grid-cols-4 lg:gap-5" aria-busy="true" aria-label="در حال بارگذاری دسته‌بندی‌ها">
      <div
        v-for="n in 4"
        :key="n"
        class="flex flex-col items-center rounded-t-full rounded-b-[16px] border border-brand-200/70 bg-brand-50 p-2 pb-4"
        :class="{ 'hidden sm:flex': n > 2, 'hidden lg:flex': n > 2 }">
        <div class="aspect-square w-full animate-pulse rounded-t-full rounded-b-[10px] bg-brand-100/80 motion-reduce:animate-none"></div>
        <div class="mt-3 h-4 w-20 animate-pulse rounded bg-brand-100/80 motion-reduce:animate-none"></div>
      </div>
    </div>

    <!-- Balanced CSS Grid when <= 4 categories (no empty desktop slot) -->
    <div v-else-if="useGridLayout" class="grid gap-3 sm:gap-4 lg:gap-5" :class="gridColsClass" dir="rtl">
      <NuxtLink
        v-for="t in visibleTypes"
        :key="t.id"
        :to="`/products?type=${t.id}`"
        class="group press-scale flex min-h-11 w-full flex-col overflow-hidden rounded-t-full rounded-b-[16px] border border-brand-200/70 bg-brand-50 p-2 pb-3 text-center shadow-resting transition-[transform,border-color,box-shadow] duration-[var(--dur-base)] ease-[var(--ease-editorial)] hover:-translate-y-1 hover:border-brand-400 hover:shadow-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none motion-reduce:hover:translate-y-0">
        <div class="aspect-square w-full overflow-hidden rounded-t-full rounded-b-[10px] bg-brand-100/70">
          <UiSmartImage
            :src="(t as any).image_url ?? null"
            :alt="t.typename"
            :fallback="TYPE_DEFAULT_IMAGE"
            priority="auto"
            class="h-full w-full"
            img-class="transition-transform duration-[var(--dur-slow)] ease-[var(--ease-editorial)] group-hover:scale-[1.06] motion-reduce:transition-none motion-reduce:group-hover:scale-100" />
        </div>

        <div class="mt-3 flex items-center justify-center gap-1 px-1">
          <span class="truncate text-xs font-bold leading-5 text-stone-800 transition-colors group-hover:text-brand-700 sm:text-sm">
            {{ t.typename }}
          </span>
          <v-icon
            icon="mdi-arrow-left"
            size="14"
            aria-hidden="true"
            class="shrink-0 text-brand-500 transition-transform duration-[var(--dur-fast)] group-hover:-translate-x-0.5 motion-reduce:transition-none" />
        </div>

        <span
          v-if="hasProductsLoaded && (productCounts[t.id] ?? 0) > 0"
          class="mt-0.5 text-xs font-medium text-stone-500 tabular-nums">
          {{ formatNumber(productCounts[t.id]) }} کالا
        </span>
      </NuxtLink>
    </div>

    <!-- Categories Swiper for > 4 items -->
    <div v-else class="select-none" dir="rtl">
      <Swiper v-bind="categorySwiperOptions" :modules="modules" @swiper="setCategoriesSwiper">
        <SwiperSlide v-for="t in visibleTypes" :key="t.id">
          <div class="py-1.5">
            <NuxtLink
              :to="`/products?type=${t.id}`"
              class="group press-scale flex min-h-11 w-full flex-col overflow-hidden rounded-t-full rounded-b-[16px] border border-brand-200/70 bg-brand-50 p-2 pb-3 text-center shadow-resting transition-[transform,border-color,box-shadow] duration-[var(--dur-base)] ease-[var(--ease-editorial)] hover:-translate-y-1 hover:border-brand-400 hover:shadow-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none motion-reduce:hover:translate-y-0">
              <div class="aspect-square w-full overflow-hidden rounded-t-full rounded-b-[10px] bg-brand-100/70">
                <UiSmartImage
                  :src="(t as any).image_url ?? null"
                  :alt="t.typename"
                  :fallback="TYPE_DEFAULT_IMAGE"
                  priority="auto"
                  class="h-full w-full"
                  img-class="transition-transform duration-[var(--dur-slow)] ease-[var(--ease-editorial)] group-hover:scale-[1.06] motion-reduce:transition-none motion-reduce:group-hover:scale-100" />
              </div>

              <div class="mt-3 flex items-center justify-center gap-1 px-1">
                <span class="truncate text-xs font-bold leading-5 text-stone-800 transition-colors group-hover:text-brand-700 sm:text-sm">
                  {{ t.typename }}
                </span>
                <v-icon
                  icon="mdi-arrow-left"
                  size="14"
                  aria-hidden="true"
                  class="shrink-0 text-brand-500 transition-transform duration-[var(--dur-fast)] group-hover:-translate-x-0.5 motion-reduce:transition-none" />
              </div>

              <span
                v-if="hasProductsLoaded && (productCounts[t.id] ?? 0) > 0"
                class="mt-0.5 text-xs font-medium text-stone-500 tabular-nums">
                {{ formatNumber(productCounts[t.id]) }} کالا
              </span>
            </NuxtLink>
          </div>
        </SwiperSlide>
      </Swiper>
    </div>
  </section>
</template>
