<script setup lang="ts">
import { ref, computed, nextTick, watch } from "vue";
import { useSectionPriority } from "~/composables/useSectionPriority";
import { mapDiscountItemToProductCard, type HomeDiscountApiItem } from "~/utils/homePage";

import { Swiper, SwiperSlide } from "swiper/vue";
import { Navigation } from "swiper/modules";
import "swiper/css";
import "swiper/css/navigation";

const modules = [Navigation];
const sectionRef = ref<HTMLElement | null>(null);
const navPrevEl = ref<HTMLElement | null>(null);
const navNextEl = ref<HTMLElement | null>(null);
const discountedSwiper = ref<any>(null);
const failedImages = ref<Set<string>>(new Set());
const products = ref<HomeDiscountApiItem[]>([]);

const setDiscountedSwiper = (s: any) => {
  discountedSwiper.value = s;
};

const { status, error, retry } = useSectionPriority(
  sectionRef,
  async (signal) => {
    const res = await $fetch<{ products?: HomeDiscountApiItem[] }>("/api/home/discounted", { signal });
    products.value = Array.isArray(res?.products) ? res.products : [];
    return products.value;
  },
  { id: "home-discounted", initialPriority: 2, rootMargin: "300px" },
);

const isLoading = computed(() => status.value === "idle" || status.value === "loading");
const hasError = computed(() => status.value === "error" || Boolean(error.value));
const hasDiscounted = computed(() => products.value.length > 0);
const shouldRenderSection = computed(() => isLoading.value || hasError.value || hasDiscounted.value);

const mappedCards = computed(() =>
  products.value.map((item) => ({
    key: `${item.id}-${item.variant_id}`,
    ...mapDiscountItemToProductCard(item, failedImages.value),
  })),
);

const reInitNav = async () => {
  await nextTick();
  if (discountedSwiper.value?.navigation) {
    try {
      discountedSwiper.value.navigation.init();
      discountedSwiper.value.navigation.update();
    } catch {}
  }
};

const onSlideClickCapture = (e: MouseEvent) => {
  if (discountedSwiper.value && discountedSwiper.value.allowClick === false) {
    e.preventDefault();
    e.stopPropagation();
  }
};

const discountedSwiperOptions = {
  slidesPerView: 1.4,
  spaceBetween: 12,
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
    480: { slidesPerView: 1.9, spaceBetween: 14 },
    640: { slidesPerView: 2.3, spaceBetween: 16 },
    1024: { slidesPerView: 3.2, spaceBetween: 18 },
    1280: { slidesPerView: 4, spaceBetween: 18 },
  },
  onBeforeInit(swiper: any) {
    swiper.params.navigation.prevEl = navPrevEl.value;
    swiper.params.navigation.nextEl = navNextEl.value;
  },
};

watch(() => products.value.length, reInitNav);
</script>

<template>
  <div ref="sectionRef">
    <section v-if="shouldRenderSection" class="page-container py-6 sm:py-8" aria-labelledby="discounted-heading">
      <div v-reveal class="rounded-panel border border-brand-200/80 bg-brand-50 p-4 sm:p-6">
        <!-- Warm brand header -->
        <div class="mb-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <span class="inline-flex items-center gap-1.5 rounded-full bg-error px-3 py-1 text-xs font-bold leading-5 text-[#fff]">
              <v-icon icon="mdi-tag-outline" size="16" aria-hidden="true" />
              تخفیف‌های منتخب
            </span>
            <h2 id="discounted-heading" class="section-title mt-2 text-stone-900">محصولات تخفیف‌خورده</h2>
            <p class="mt-1 text-xs sm:text-sm text-stone-600">کالاهایی که هم‌اکنون با تخفیف عرضه می‌شوند.</p>
          </div>

          <div class="flex flex-wrap items-center gap-2">
            <div v-if="!isLoading && !hasError && hasDiscounted" class="hidden sm:flex items-center gap-2">
              <button
                ref="navPrevEl"
                type="button"
                aria-label="تخفیفی قبلی"
                class="press-scale flex h-11 w-11 items-center justify-center rounded-full border border-brand-200 bg-[#fff] text-stone-700 shadow-resting cursor-pointer transition-colors hover:border-brand-400 hover:bg-brand-100 focus-visible:outline-2 focus-visible:outline-primary motion-reduce:transition-none">
                <v-icon icon="mdi-chevron-right" size="22" aria-hidden="true" />
              </button>
              <button
                ref="navNextEl"
                type="button"
                aria-label="تخفیفی بعدی"
                class="press-scale flex h-11 w-11 items-center justify-center rounded-full border border-brand-200 bg-[#fff] text-stone-700 shadow-resting cursor-pointer transition-colors hover:border-brand-400 hover:bg-brand-100 focus-visible:outline-2 focus-visible:outline-primary motion-reduce:transition-none">
                <v-icon icon="mdi-chevron-left" size="22" aria-hidden="true" />
              </button>
            </div>

            <NuxtLink
              to="/products?discounted=1"
              class="press-scale inline-flex h-11 items-center gap-2 rounded-control bg-primary px-4 text-xs sm:text-sm font-bold text-[#fff] shadow-resting transition-colors hover:bg-brand-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none">
              مشاهده همه
              <v-icon icon="mdi-arrow-left" size="18" aria-hidden="true" />
            </NuxtLink>
          </div>
        </div>

        <!-- Loading skeletons -->
        <div
          v-if="isLoading"
          class="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4 md:gap-4"
          aria-busy="true"
          aria-label="در حال بارگذاری محصولات تخفیف‌خورده">
          <ProductCardSkeleton v-for="n in 4" :key="n" />
        </div>

        <!-- Error + Retry -->
        <div
          v-else-if="hasError"
          role="alert"
          class="flex flex-col items-center gap-3 rounded-card border border-error/25 bg-[#fff] px-4 py-8 text-center">
          <v-icon icon="mdi-alert-circle-outline" size="36" color="error" aria-hidden="true" />
          <p class="text-sm font-bold text-stone-800">خطا در دریافت محصولات تخفیف‌خورده</p>
          <p class="text-xs text-stone-600">لطفاً اتصال خود را بررسی کرده و دوباره تلاش کنید.</p>
          <v-btn color="primary" variant="flat" height="44" @click="retry()">تلاش مجدد</v-btn>
        </div>

        <!-- Shared ProductCard Carousel -->
        <div v-else-if="hasDiscounted" class="select-none" dir="rtl">
          <Swiper v-bind="discountedSwiperOptions" :modules="modules" class="discounted-swiper" @swiper="setDiscountedSwiper">
            <SwiperSlide v-for="card in mappedCards" :key="card.key">
              <div class="flex h-full w-full flex-col" @click.capture="onSlideClickCapture">
                <ProductCard :product="card.product" :low-stock-text="card.lowStockText" />
              </div>
            </SwiperSlide>
          </Swiper>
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

:deep(.discounted-swiper) {
  padding-block: 4px 12px;
  padding-inline: 2px;
}

:deep(.discounted-swiper .swiper-slide) {
  height: auto;
  display: flex;
}
</style>
