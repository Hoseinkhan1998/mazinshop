<script setup lang="ts">
import { ref, computed, onMounted, nextTick, watch } from "vue";
import { mapDiscountItemToProductCard, type HomeDiscountApiItem } from "~/utils/homePage";

import { Swiper, SwiperSlide } from "swiper/vue";
import { Navigation } from "swiper/modules";
import "swiper/css";
import "swiper/css/navigation";

const modules = [Navigation];
const navPrevEl = ref<HTMLElement | null>(null);
const navNextEl = ref<HTMLElement | null>(null);
const discountedSwiper = ref<any>(null);
const failedImages = ref<Set<string>>(new Set());

const setDiscountedSwiper = (s: any) => {
  discountedSwiper.value = s;
};

const { data, pending, error, refresh } = await useFetch<{ products: HomeDiscountApiItem[] }>("/api/home/discounted", { server: true });

const products = computed(() => data.value?.products ?? []);
const hasDiscounted = computed(() => products.value.length > 0);
const shouldRenderSection = computed(() => pending.value || Boolean(error.value) || hasDiscounted.value);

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

onMounted(reInitNav);
watch(() => products.value.length, reInitNav);
</script>

<template>
  <section v-if="shouldRenderSection" class="page-container py-6 sm:py-8" aria-labelledby="discounted-heading">
    <div class="rounded-panel border-[1px] border-brand-200 bg-brand-50 p-4 sm:p-6">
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
          <div v-if="!pending && !error && hasDiscounted" class="hidden sm:flex items-center gap-2">
            <button
              ref="navPrevEl"
              type="button"
              aria-label="تخفیفی قبلی"
              class="flex h-11 w-11 items-center justify-center rounded-full border-[1px] border-brand-200 bg-[#fff] text-stone-700 shadow-resting cursor-pointer transition-colors hover:border-brand-400 hover:bg-brand-100 focus-visible:outline-2 focus-visible:outline-primary motion-reduce:transition-none">
              <v-icon icon="mdi-chevron-right" size="22" aria-hidden="true" />
            </button>
            <button
              ref="navNextEl"
              type="button"
              aria-label="تخفیفی بعدی"
              class="flex h-11 w-11 items-center justify-center rounded-full border-[1px] border-brand-200 bg-[#fff] text-stone-700 shadow-resting cursor-pointer transition-colors hover:border-brand-400 hover:bg-brand-100 focus-visible:outline-2 focus-visible:outline-primary motion-reduce:transition-none">
              <v-icon icon="mdi-chevron-left" size="22" aria-hidden="true" />
            </button>
          </div>

          <NuxtLink
            to="/products?discounted=1"
            class="inline-flex h-11 items-center gap-2 rounded-control bg-primary px-4 text-xs sm:text-sm font-bold text-[#fff] shadow-resting transition-colors hover:bg-brand-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none">
            مشاهده همه
            <v-icon icon="mdi-arrow-left" size="18" aria-hidden="true" />
          </NuxtLink>
        </div>
      </div>

      <!-- Loading skeletons -->
      <div
        v-if="pending"
        class="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4 md:gap-4"
        aria-busy="true"
        aria-label="در حال بارگذاری محصولات تخفیف‌خورده">
        <ProductCardSkeleton v-for="n in 4" :key="n" />
      </div>

      <!-- Error + Retry -->
      <div
        v-else-if="error"
        role="alert"
        class="flex flex-col items-center gap-3 rounded-card border-[1px] border-error/25 bg-[#fff] px-4 py-8 text-center">
        <v-icon icon="mdi-alert-circle-outline" size="36" color="error" aria-hidden="true" />
        <p class="text-sm font-bold text-stone-800">خطا در دریافت محصولات تخفیف‌خورده</p>
        <p class="text-xs text-stone-600">لطفاً اتصال خود را بررسی کرده و دوباره تلاش کنید.</p>
        <v-btn color="primary" variant="flat" height="44" @click="refresh()">تلاش مجدد</v-btn>
      </div>

      <!-- Shared ProductCard Carousel -->
      <div v-else-if="hasDiscounted" class="select-none" dir="rtl">
        <Swiper v-bind="discountedSwiperOptions" :modules="modules" @swiper="setDiscountedSwiper">
          <SwiperSlide v-for="card in mappedCards" :key="card.key" class="!h-auto">
            <div class="h-full py-1" @click.capture="onSlideClickCapture">
              <ProductCard :product="card.product" :low-stock-text="card.lowStockText" />
            </div>
          </SwiperSlide>
        </Swiper>
      </div>
    </div>
  </section>
</template>

<style scoped>
img {
  -webkit-user-drag: none;
  user-drag: none;
}
</style>
