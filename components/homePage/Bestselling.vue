<script setup lang="ts">
import { ref, computed, onMounted, nextTick } from "vue";
import { TYPE_DEFAULT_IMAGE, resolveSafeImage } from "~/utils/homePage";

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

const products = ref<MostViewedProduct[]>([]);
const pending = ref(true);
const errorMessage = ref<string | null>(null);
const failedImages = ref<Set<string>>(new Set());

const modules = [Grid, Navigation];
const navPrevEl = ref<HTMLElement | null>(null);
const navNextEl = ref<HTMLElement | null>(null);
const bestSwiper = ref<any>(null);

const setBestSwiper = (s: any) => {
  bestSwiper.value = s;
};

const shouldRender = computed(() => pending.value || Boolean(errorMessage.value) || products.value.length > 0);

const getImage = (url: string) => resolveSafeImage(url, TYPE_DEFAULT_IMAGE, failedImages.value);
const markImageFailed = (url: string) => {
  const trimmed = (url || "").trim();
  if (!trimmed || trimmed === TYPE_DEFAULT_IMAGE || failedImages.value.has(trimmed)) return;
  const next = new Set(failedImages.value);
  next.add(trimmed);
  failedImages.value = next;
};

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

async function fetchMostViewed() {
  pending.value = true;
  errorMessage.value = null;
  try {
    const res = await $fetch<{ products: any[] }>("/api/products/most-viewed?limit=10");
    products.value = (res.products || []).map((x) => ({
      id: x.id,
      title: x.title,
      image: x.image || "",
      price: Number(x.price || 0),
      originalPrice: x.originalPrice != null ? Number(x.originalPrice) : null,
      discountPercent: Number(x.discountPercent || 0),
      outOfStock: Boolean(x.outOfStock),
    }));
  } catch (e) {
    console.error("most-viewed fetch error:", e);
    products.value = [];
    errorMessage.value = "خطا در دریافت محصولات پربازدید.";
  } finally {
    pending.value = false;
    await reInitNav();
  }
}

onMounted(fetchMostViewed);
</script>

<template>
  <section v-if="shouldRender" class="page-container py-6 sm:py-8" aria-labelledby="most-viewed-heading">
    <div class="rounded-panel border-[1px] border-brand-200 bg-[#fff] shadow-resting overflow-hidden">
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
          <div v-if="!pending && !errorMessage && products.length > 0" class="hidden sm:flex items-center gap-2">
            <button
              ref="navPrevEl"
              type="button"
              aria-label="قبلی"
              class="flex h-11 w-11 items-center justify-center rounded-full border-[1px] border-brand-200 bg-[#fff] text-stone-700 shadow-resting cursor-pointer transition-colors hover:border-brand-400 hover:bg-brand-50 focus-visible:outline-2 focus-visible:outline-primary motion-reduce:transition-none">
              <v-icon icon="mdi-chevron-right" size="22" aria-hidden="true" />
            </button>
            <button
              ref="navNextEl"
              type="button"
              aria-label="بعدی"
              class="flex h-11 w-11 items-center justify-center rounded-full border-[1px] border-brand-200 bg-[#fff] text-stone-700 shadow-resting cursor-pointer transition-colors hover:border-brand-400 hover:bg-brand-50 focus-visible:outline-2 focus-visible:outline-primary motion-reduce:transition-none">
              <v-icon icon="mdi-chevron-left" size="22" aria-hidden="true" />
            </button>
          </div>

          <NuxtLink
            to="/products"
            class="hidden sm:inline-flex h-11 items-center gap-2 rounded-control bg-primary px-4 text-sm font-bold text-[#fff] shadow-resting transition-colors hover:bg-brand-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none">
            مشاهده همه
            <v-icon icon="mdi-arrow-left" size="18" aria-hidden="true" />
          </NuxtLink>
        </div>
      </div>

      <!-- Body -->
      <div class="p-4 sm:p-5">
        <!-- Loading skeletons -->
        <div
          v-if="pending"
          class="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3"
          aria-busy="true"
          aria-label="در حال بارگذاری محصولات پربازدید">
          <div
            v-for="n in 6"
            :key="n"
            class="flex items-center gap-3 rounded-card border-[1px] border-brand-200 bg-brand-50/50 p-3">
            <div class="h-16 w-16 shrink-0 animate-pulse rounded-input bg-stone-200 motion-reduce:animate-none"></div>
            <div class="flex flex-1 flex-col gap-2">
              <div class="h-4 w-3/4 animate-pulse rounded bg-stone-200 motion-reduce:animate-none"></div>
              <div class="h-4 w-1/2 animate-pulse rounded bg-stone-200 motion-reduce:animate-none"></div>
            </div>
          </div>
        </div>

        <!-- Error + Retry -->
        <div
          v-else-if="errorMessage"
          role="alert"
          class="flex flex-col items-center gap-3 rounded-card border-[1px] border-error/25 bg-brand-50/50 px-4 py-8 text-center">
          <v-icon icon="mdi-alert-circle-outline" size="36" color="error" aria-hidden="true" />
          <p class="text-sm font-bold text-stone-800">{{ errorMessage }}</p>
          <p class="text-xs text-stone-600">لطفاً اتصال خود را بررسی کرده و دوباره تلاش کنید.</p>
          <v-btn color="primary" variant="flat" height="44" @click="fetchMostViewed">تلاش مجدد</v-btn>
        </div>

        <!-- Compact 2-row Showcase -->
        <div v-else class="select-none" dir="rtl">
          <Swiper v-bind="swiperOptions" :modules="modules" class="bestSwiper" @swiper="setBestSwiper">
            <SwiperSlide v-for="p in products" :key="p.id">
              <div class="py-1" @click.capture="onSlideClickCapture">
                <NuxtLink
                  :to="`/products/${p.id}`"
                  class="group flex min-h-20 items-center gap-3 rounded-card border-[1px] border-brand-200 bg-[#fff] p-2.5 pe-3 transition-colors duration-300 hover:border-brand-400 hover:bg-brand-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none">
                  <div class="h-16 w-16 shrink-0 overflow-hidden rounded-input bg-stone-100">
                    <img
                      :src="getImage(p.image)"
                      :alt="p.title"
                      loading="lazy"
                      draggable="false"
                      class="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100"
                      :class="{ 'grayscale opacity-[0.6]': p.outOfStock }"
                      @error="markImageFailed(p.image)" />
                  </div>

                  <div class="min-w-0 flex-1">
                    <h3 class="line-clamp-1 text-sm font-bold text-stone-800">{{ p.title }}</h3>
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
          v-if="!pending && !errorMessage && products.length > 0"
          to="/products"
          class="mt-5 flex h-12 w-full items-center justify-center gap-2 rounded-control bg-primary text-sm font-bold text-[#fff] shadow-resting transition-colors hover:bg-brand-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:hidden motion-reduce:transition-none">
          مشاهده همه
          <v-icon icon="mdi-arrow-left" size="18" aria-hidden="true" />
        </NuxtLink>
      </div>
    </div>
  </section>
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
