<script setup lang="ts">
import { ref, computed, nextTick, watch } from "vue";
import { useSectionPriority } from "~/composables/useSectionPriority";
import { TYPE_DEFAULT_IMAGE } from "~/utils/homePage";

import { Swiper, SwiperSlide } from "swiper/vue";
import { Grid, Navigation } from "swiper/modules";
import "swiper/css";
import "swiper/css/grid";
import "swiper/css/navigation";

type MostViewedProduct = {
  id: number;
  title: string;
  image: string;
  price: number;
  originalPrice: number | null;
  discountPercent: number;
  outOfStock: boolean;
};

const sectionRef = ref<HTMLElement | null>(null);
const products = ref<MostViewedProduct[]>([]);

const modules = [Grid, Navigation];
const navPrevEl = ref<HTMLElement | null>(null);
const navNextEl = ref<HTMLElement | null>(null);
const bestSwiper = ref<any>(null);

const setBestSwiper = (s: any) => {
  bestSwiper.value = s;
};

const { status, error, retry } = useSectionPriority(
  sectionRef,
  async (signal) => {
    const res = await $fetch<{ products?: any[] }>("/api/products/most-viewed?limit=10", { signal });
    products.value = (res?.products || []).map((x) => ({
      id: x.id,
      title: x.title,
      image: x.image || "",
      price: Number(x.price || 0),
      originalPrice: x.originalPrice != null ? Number(x.originalPrice) : null,
      discountPercent: Number(x.discountPercent || 0),
      outOfStock: Boolean(x.outOfStock),
    }));
    return products.value;
  },
  { id: "home-bestselling", initialPriority: 2, rootMargin: "300px" },
);

const isLoading = computed(() => status.value === "idle" || status.value === "loading");
const hasError = computed(() => status.value === "error" || Boolean(error.value));
const shouldRender = computed(() => isLoading.value || hasError.value || products.value.length > 0);

const onSlideClickCapture = (e: MouseEvent) => {
  if (bestSwiper.value && bestSwiper.value.allowClick === false) {
    e.preventDefault();
    e.stopPropagation();
  }
};

const swiperOptions = {
  slidesPerView: 1.15,
  spaceBetween: 12,
  speed: 600,
  grabCursor: true,
  watchOverflow: true,
  preventClicks: true,
  preventClicksPropagation: true,
  grid: { rows: 2, fill: "row" as const },
  navigation: {
    prevEl: null as any,
    nextEl: null as any,
    disabledClass: "opacity-35 pointer-events-none",
  },
  onBeforeInit(swiper: any) {
    swiper.params.navigation.prevEl = navPrevEl.value;
    swiper.params.navigation.nextEl = navNextEl.value;
  },
  breakpoints: {
    480: { slidesPerView: 1.5, spaceBetween: 14 },
    640: { slidesPerView: 2.1, spaceBetween: 16 },
    1024: { slidesPerView: 3, spaceBetween: 16 },
    1280: { slidesPerView: 3.2, spaceBetween: 18 },
  },
};

const reInitNav = async () => {
  await nextTick();
  if (bestSwiper.value?.navigation) {
    try {
      bestSwiper.value.navigation.init();
      bestSwiper.value.navigation.update();
    } catch {}
  }
};

watch(() => products.value.length, reInitNav);
</script>

<template>
  <div ref="sectionRef">
    <section v-if="shouldRender" class="page-container py-6 sm:py-8" aria-labelledby="most-viewed-heading">
      <div v-reveal class="overflow-hidden rounded-panel border border-brand-200/80 bg-[#fff] shadow-resting">
        <!-- Header -->
        <div class="flex flex-col gap-4 border-b border-brand-200 bg-brand-100/70 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div>
            <span class="inline-flex items-center gap-1.5 rounded-full bg-brand-800 px-3 py-1 text-xs font-bold leading-5 text-[#fff]">
              <v-icon icon="mdi-eye-outline" size="16" aria-hidden="true" />
              پربازدیدترین‌ها
            </span>
            <h2 id="most-viewed-heading" class="section-title mt-2 text-stone-900">محصولاتی که بیشتر دیده شده‌اند</h2>
          </div>

          <div class="flex items-center gap-2">
            <div v-if="!isLoading && !hasError && products.length > 0" class="hidden sm:flex items-center gap-2">
              <button
                ref="navPrevEl"
                type="button"
                aria-label="قبلی"
                class="press-scale flex h-11 w-11 items-center justify-center rounded-full border border-brand-200 bg-[#fff] text-stone-700 shadow-resting cursor-pointer transition-colors hover:border-brand-400 hover:bg-brand-50 focus-visible:outline-2 focus-visible:outline-primary motion-reduce:transition-none">
                <v-icon icon="mdi-chevron-right" size="22" aria-hidden="true" />
              </button>
              <button
                ref="navNextEl"
                type="button"
                aria-label="بعدی"
                class="press-scale flex h-11 w-11 items-center justify-center rounded-full border border-brand-200 bg-[#fff] text-stone-700 shadow-resting cursor-pointer transition-colors hover:border-brand-400 hover:bg-brand-50 focus-visible:outline-2 focus-visible:outline-primary motion-reduce:transition-none">
                <v-icon icon="mdi-chevron-left" size="22" aria-hidden="true" />
              </button>
            </div>

            <NuxtLink
              to="/products"
              class="press-scale hidden sm:inline-flex h-11 items-center gap-2 rounded-control bg-primary px-4 text-sm font-bold text-[#fff] shadow-resting transition-colors hover:bg-brand-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none">
              مشاهده همه
              <v-icon icon="mdi-arrow-left" size="18" aria-hidden="true" />
            </NuxtLink>
          </div>
        </div>

        <!-- Body -->
        <div class="p-4 sm:p-5">
          <!-- Loading skeletons -->
          <div
            v-if="isLoading"
            class="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3"
            aria-busy="true"
            aria-label="در حال بارگذاری محصولات پربازدید">
            <div
              v-for="n in 6"
              :key="n"
              class="flex items-center gap-3 rounded-[18px] border border-brand-200/70 bg-brand-50/50 p-3">
              <div class="h-16 w-16 shrink-0 animate-pulse rounded-input bg-brand-100/80 motion-reduce:animate-none"></div>
              <div class="flex flex-1 flex-col gap-2">
                <div class="h-4 w-3/4 animate-pulse rounded bg-brand-100/80 motion-reduce:animate-none"></div>
                <div class="h-4 w-1/2 animate-pulse rounded bg-brand-100/80 motion-reduce:animate-none"></div>
              </div>
            </div>
          </div>

          <!-- Error + Retry -->
          <div
            v-else-if="hasError"
            role="alert"
            class="flex flex-col items-center gap-3 rounded-card border border-error/25 bg-brand-50/50 px-4 py-8 text-center">
            <v-icon icon="mdi-alert-circle-outline" size="36" color="error" aria-hidden="true" />
            <p class="text-sm font-bold text-stone-800">خطا در دریافت محصولات پربازدید.</p>
            <p class="text-xs text-stone-600">لطفاً اتصال خود را بررسی کرده و دوباره تلاش کنید.</p>
            <v-btn color="primary" variant="flat" height="44" @click="retry()">تلاش مجدد</v-btn>
          </div>

          <!-- Compact 2-row Showcase -->
          <div v-else class="select-none" dir="rtl">
            <Swiper v-bind="swiperOptions" :modules="modules" class="bestSwiper" @swiper="setBestSwiper">
              <SwiperSlide v-for="p in products" :key="p.id">
                <div class="py-1" @click.capture="onSlideClickCapture">
                  <NuxtLink
                    :to="`/products/${p.id}`"
                    class="group press-scale flex min-h-20 items-center gap-3 rounded-[18px] border border-brand-200/70 bg-[#fff] p-2.5 pe-3 transition-[transform,border-color,background-color,box-shadow] duration-[var(--dur-base)] ease-[var(--ease-editorial)] hover:-translate-y-0.5 hover:border-brand-400 hover:bg-brand-50 hover:shadow-resting focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none motion-reduce:hover:translate-y-0">
                    <div class="h-16 w-16 shrink-0 overflow-hidden rounded-input bg-brand-100/70">
                      <UiSmartImage
                        :src="p.image || null"
                        :alt="p.title"
                        :fallback="TYPE_DEFAULT_IMAGE"
                        priority="auto"
                        :grayscale="p.outOfStock"
                        class="h-full w-full"
                        img-class="transition-transform duration-[var(--dur-slow)] ease-[var(--ease-editorial)] group-hover:scale-[1.06] motion-reduce:transition-none motion-reduce:group-hover:scale-100" />
                    </div>

                    <div class="min-w-0 flex-1">
                      <h3 class="line-clamp-1 text-sm font-bold text-stone-800 transition-colors group-hover:text-brand-700">{{ p.title }}</h3>
                      <div class="mt-1 flex justify-start">
                        <UiPriceTag
                          :price="p.price"
                          :original-price="p.originalPrice"
                          :percent="p.discountPercent"
                          :out-of-stock="p.outOfStock"
                          size="sm" />
                      </div>
                    </div>

                    <span
                      class="flex h-9 w-9 shrink-0 items-center justify-center rounded-control bg-brand-50 text-brand-600 transition-colors group-hover:bg-brand-100 motion-reduce:transition-none"
                      aria-hidden="true">
                      <v-icon icon="mdi-arrow-left" size="18" />
                    </span>
                  </NuxtLink>
                </div>
              </SwiperSlide>
            </Swiper>
          </div>

          <!-- Visible Mobile CTA -->
          <NuxtLink
            v-if="!isLoading && !hasError && products.length > 0"
            to="/products"
            class="press-scale mt-5 flex h-12 w-full items-center justify-center gap-2 rounded-control bg-primary text-sm font-bold text-[#fff] shadow-resting transition-colors hover:bg-brand-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:hidden motion-reduce:transition-none">
            مشاهده همه
            <v-icon icon="mdi-arrow-left" size="18" aria-hidden="true" />
          </NuxtLink>
        </div>
      </div>
    </section>
  </div>
</template>

<style scoped>
img {
  -webkit-user-drag: none;
  user-drag: none;
}

:deep(.bestSwiper .swiper-slide) {
  height: auto;
}
</style>
