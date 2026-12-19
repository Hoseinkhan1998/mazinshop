<script setup lang="ts">
import { ref, computed, onMounted, nextTick } from "vue";
import { useTypesStore } from "~/stores/types";
import { useProductStore } from "~/stores/products";
import { TYPE_DEFAULT_IMAGE, resolveSafeImage } from "~/utils/homePage";

import { Swiper, SwiperSlide } from "swiper/vue";
import { Navigation } from "swiper/modules";
import "swiper/css";
import "swiper/css/navigation";

const typesStore = useTypesStore();
const productStore = useProductStore();

const modules = [Navigation];
const loading = ref(false);
const failedImages = ref<Set<string>>(new Set());

const navPrevEl = ref<HTMLElement | null>(null);
const navNextEl = ref<HTMLElement | null>(null);
const categoriesSwiper = ref<any>(null);

const setCategoriesSwiper = (s: any) => {
  categoriesSwiper.value = s;
};

const visibleTypes = computed(() => {
  if (!typesStore.types.length || !productStore.products.length) return [];
  return typesStore.types.filter((t) => productStore.products.some((p) => p.type_id === t.id));
});

const getTypeImage = (url: string | null | undefined) => resolveSafeImage(url, TYPE_DEFAULT_IMAGE, failedImages.value);

const markImageFailed = (url: string | null | undefined) => {
  const trimmed = typeof url === "string" ? url.trim() : "";
  if (!trimmed || trimmed === TYPE_DEFAULT_IMAGE || failedImages.value.has(trimmed)) return;
  const next = new Set(failedImages.value);
  next.add(trimmed);
  failedImages.value = next;
};

const initNav = async () => {
  await nextTick();
  if (categoriesSwiper.value?.navigation) {
    try {
      categoriesSwiper.value.navigation.init();
      categoriesSwiper.value.navigation.update();
    } catch {}
  }
};

onMounted(async () => {
  const needsFetch = typesStore.types.length === 0 || productStore.products.length === 0;
  if (needsFetch) {
    loading.value = true;
    try {
      if (typesStore.types.length === 0) await typesStore.fetchTypes();
      if (productStore.products.length === 0) await productStore.fetchProducts();
    } catch (err) {
      console.error("categories load error:", err);
    } finally {
      loading.value = false;
    }
  }
  await initNav();
});

const categorySwiperOptions = {
  slidesPerView: 2.6,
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
  <section v-if="loading || visibleTypes.length" class="page-container py-6 sm:py-8" aria-labelledby="categories-heading">
    <div class="mb-5 flex items-center justify-between gap-3">
      <h2 id="categories-heading" class="section-title border-s-4 border-brand-400 ps-3 text-stone-800">
        دسته‌بندی‌ها
      </h2>

      <!-- Desktop/tablet arrows in header row so mobile keeps full swipe width -->
      <div v-if="visibleTypes.length > 2" class="hidden sm:flex items-center gap-2">
        <button
          ref="navPrevEl"
          type="button"
          aria-label="دسته قبلی"
          class="flex h-11 w-11 items-center justify-center rounded-full border-[1px] border-brand-200 bg-[#fff] text-stone-700 shadow-resting cursor-pointer transition-colors hover:border-brand-400 hover:bg-brand-50 focus-visible:outline-2 focus-visible:outline-primary motion-reduce:transition-none">
          <v-icon icon="mdi-chevron-right" size="22" aria-hidden="true" />
        </button>
        <button
          ref="navNextEl"
          type="button"
          aria-label="دسته بعدی"
          class="flex h-11 w-11 items-center justify-center rounded-full border-[1px] border-brand-200 bg-[#fff] text-stone-700 shadow-resting cursor-pointer transition-colors hover:border-brand-400 hover:bg-brand-50 focus-visible:outline-2 focus-visible:outline-primary motion-reduce:transition-none">
          <v-icon icon="mdi-chevron-left" size="22" aria-hidden="true" />
        </button>
      </div>
    </div>

    <!-- Loading skeleton -->
    <div v-if="loading && !visibleTypes.length" class="flex gap-4 overflow-hidden py-2" aria-busy="true" aria-label="در حال بارگذاری دسته‌بندی‌ها">
      <div v-for="n in 5" :key="n" class="flex w-24 shrink-0 flex-col items-center gap-3 sm:w-28 lg:w-36">
        <div class="aspect-square w-full animate-pulse rounded-full bg-stone-200 motion-reduce:animate-none"></div>
        <div class="h-3.5 w-16 animate-pulse rounded bg-stone-200 motion-reduce:animate-none"></div>
      </div>
    </div>

    <!-- Categories Swiper -->
    <div v-else class="select-none" dir="rtl">
      <Swiper v-bind="categorySwiperOptions" :modules="modules" @swiper="setCategoriesSwiper">
        <SwiperSlide v-for="t in visibleTypes" :key="t.id">
          <div class="py-2">
            <NuxtLink
              :to="`/products?type=${t.id}`"
              class="group flex min-h-11 w-full flex-col items-center rounded-card p-1 text-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
              <div class="w-24 sm:w-28 lg:w-36 aspect-square overflow-hidden rounded-full border-[3px] border-brand-200 bg-brand-50 shadow-resting transition-colors duration-300 group-hover:border-brand-500 motion-reduce:transition-none">
                <img
                  :src="getTypeImage((t as any).image_url)"
                  :alt="t.typename"
                  loading="lazy"
                  draggable="false"
                  class="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100"
                  @error="markImageFailed((t as any).image_url)" />
              </div>
              <span class="mt-3 text-xs sm:text-sm font-bold leading-5 text-stone-700 group-hover:text-brand-800">
                {{ t.typename }}
              </span>
            </NuxtLink>
          </div>
        </SwiperSlide>
      </Swiper>
    </div>
  </section>
</template>
