<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, watch } from "vue";
import { useTypesStore } from "~/stores/types";
import { useProductStore } from "~/stores/products";
import { formatNumber } from "~/utils/format";
import { HERO_DEFAULT_IMAGE, resolveHeroSlides } from "~/utils/homePage";

useHead({
  title: "مزین شاپ | لوازم و متریال دکوراسیون خانه",
});

// Only truthful statements backed by existing pages
const features = [
  { to: "/returns", icon: "mdi-history", title: "۷ روز کاری مهلت انصراف", text: "شرایط بازگشت کالا را بخوانید" },
  { to: "/shipping", icon: "mdi-truck-outline", title: "شیوه ارسال", text: "هزینه و زمان ارسال پیش از خرید اعلام می‌شود" },
  { to: "/contactus", icon: "mdi-message-text-outline", title: "پاسخ‌گویی و شکایات", text: "راه‌های ارتباط با ما" },
];

const typesStore = useTypesStore();
const productStore = useProductStore();

const failedHeroImages = ref<Set<string>>(new Set());
const currentImageIndex = ref(0);
const isPaused = ref(false);
const prefersReducedMotion = ref(false);

let autoPlayInterval: ReturnType<typeof setInterval> | null = null;
let reducedMotionQuery: MediaQueryList | null = null;
let touchStartX: number | null = null;
let touchStartY: number | null = null;

const totalProductsCount = computed(() => productStore.products?.length || 0);
const formattedProductCount = computed(() => formatNumber(totalProductsCount.value));

const heroSlides = computed(() => resolveHeroSlides(typesStore.types, productStore.products, failedHeroImages.value));
const activeSlide = computed(() => heroSlides.value[currentImageIndex.value] ?? heroSlides.value[0]);
const hasMultipleHeroSlides = computed(() => heroSlides.value.length > 1);

const markHeroImageFailed = (url: string | null | undefined) => {
  const trimmed = typeof url === "string" ? url.trim() : "";
  if (!trimmed || trimmed === HERO_DEFAULT_IMAGE || failedHeroImages.value.has(trimmed)) return;
  const next = new Set(failedHeroImages.value);
  next.add(trimmed);
  failedHeroImages.value = next;
};

const nextImage = () => {
  if (!heroSlides.value.length) return;
  currentImageIndex.value = (currentImageIndex.value + 1) % heroSlides.value.length;
};

const prevImage = () => {
  if (!heroSlides.value.length) return;
  currentImageIndex.value = (currentImageIndex.value - 1 + heroSlides.value.length) % heroSlides.value.length;
};

const stopAutoPlay = () => {
  if (autoPlayInterval) clearInterval(autoPlayInterval);
  autoPlayInterval = null;
};

const startAutoPlay = () => {
  stopAutoPlay();
  if (!import.meta.client) return;
  if (!hasMultipleHeroSlides.value || isPaused.value || prefersReducedMotion.value) return;
  autoPlayInterval = setInterval(nextImage, 6000);
};

const setImage = (index: number) => {
  if (!heroSlides.value.length) return;
  currentImageIndex.value = Math.max(0, Math.min(index, heroSlides.value.length - 1));
  startAutoPlay();
};

const handlePause = () => {
  isPaused.value = true;
  stopAutoPlay();
};

const handleResume = () => {
  isPaused.value = false;
  startAutoPlay();
};

const onHeroTouchStart = (e: TouchEvent) => {
  const t = e.touches[0];
  if (!t) return;
  touchStartX = t.clientX;
  touchStartY = t.clientY;
};

const onHeroTouchEnd = (e: TouchEvent) => {
  if (touchStartX === null || touchStartY === null || !hasMultipleHeroSlides.value) return;
  const t = e.changedTouches[0];
  if (!t) return;
  const dx = t.clientX - touchStartX;
  const dy = t.clientY - touchStartY;
  touchStartX = null;
  touchStartY = null;
  if (Math.abs(dx) < 40 || Math.abs(dx) <= Math.abs(dy)) return;
  // RTL-aware swipe
  if (dx > 0) nextImage();
  else prevImage();
  startAutoPlay();
};

const onReducedMotionChange = (e: MediaQueryListEvent) => {
  prefersReducedMotion.value = e.matches;
  if (e.matches) stopAutoPlay();
  else startAutoPlay();
};

watch(
  () => heroSlides.value.length,
  () => {
    currentImageIndex.value = 0;
    startAutoPlay();
  },
);

onMounted(async () => {
  if (import.meta.client && window.matchMedia) {
    reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    prefersReducedMotion.value = reducedMotionQuery.matches;
    reducedMotionQuery.addEventListener("change", onReducedMotionChange);
  }

  if (!typesStore.types.length) await typesStore.fetchTypes();
  if (!productStore.products.length) await productStore.fetchProducts();

  startAutoPlay();
});

onUnmounted(() => {
  stopAutoPlay();
  reducedMotionQuery?.removeEventListener("change", onReducedMotionChange);
});
</script>

<template>
  <div class="w-full" dir="rtl">
    <!-- Hero Section -->
    <section
      aria-label="معرفی فروشگاه مزین شاپ"
      class="relative flex min-h-[400px] w-full items-center overflow-hidden bg-brand-900 sm:min-h-[440px] lg:min-h-[520px] xl:min-h-[560px]"
      @mouseenter="handlePause"
      @mouseleave="handleResume"
      @focusin="handlePause"
      @focusout="handleResume"
      @touchstart.passive="onHeroTouchStart"
      @touchend.passive="onHeroTouchEnd">
      <!-- Real background <img> so broken URLs cleanly fall back -->
      <img
        :key="activeSlide?.id ?? 'default'"
        :src="activeSlide?.image || HERO_DEFAULT_IMAGE"
        :alt="activeSlide?.title || 'مزین شاپ'"
        class="hero-bg-img absolute inset-0 h-full w-full object-cover"
        @error="markHeroImageFailed(activeSlide?.image)" />

      <!-- Warm dark scrim for strong text contrast -->
      <div
        aria-hidden="true"
        class="absolute inset-0 bg-gradient-to-l from-brand-900/90 via-brand-900/65 to-brand-900/30"></div>

      <!-- Content -->
      <div class="page-container relative z-10 w-full py-12 sm:py-16 lg:py-20">
        <div class="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
          <div class="min-w-0 text-[#fff] lg:col-span-8">
            <h1 class="text-2xl font-black leading-heading sm:text-4xl lg:text-5xl">
              {{ activeSlide?.title }}
            </h1>
            <p class="mt-4 max-w-xl text-sm leading-body text-brand-50/90 sm:text-base">
              {{ activeSlide?.subtitle }}
            </p>

            <div class="mt-6 flex flex-wrap items-center gap-3">
              <NuxtLink
                :to="activeSlide?.ctaTo || '/products'"
                class="inline-flex h-12 items-center gap-2 rounded-full bg-[#fff] px-6 text-sm font-bold text-brand-900 shadow-overlay transition-colors hover:bg-brand-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#fff] motion-reduce:transition-none">
                <span>همین حالا خرید کنید</span>
                <v-icon icon="mdi-arrow-left" size="20" aria-hidden="true" />
              </NuxtLink>
            </div>

            <div v-if="totalProductsCount > 0" class="mt-8 flex items-center gap-4 border-s-2 border-brand-400 ps-4">
              <div>
                <div class="text-2xl font-black text-[#fff]">{{ formattedProductCount }}</div>
                <div class="text-xs font-bold text-brand-100/90">تنوع کالا</div>
              </div>
            </div>
          </div>

          <!-- Accessible desktop slide controls -->
          <div v-if="hasMultipleHeroSlides" class="hidden justify-end lg:col-span-4 lg:flex">
            <div class="flex flex-col items-center gap-1 rounded-full border border-[#fff]/25 bg-brand-900/70 p-2 backdrop-blur-md">
              <button
                type="button"
                aria-label="اسلاید قبلی"
                class="flex h-11 w-11 items-center justify-center rounded-full text-[#fff] cursor-pointer transition-colors hover:bg-[#fff]/15 focus-visible:outline-2 focus-visible:outline-[#fff] motion-reduce:transition-none"
                @click="
                  prevImage();
                  startAutoPlay();
                ">
                <v-icon icon="mdi-chevron-up" size="24" aria-hidden="true" />
              </button>

              <button
                v-for="(slide, index) in heroSlides"
                :key="slide.id ?? `default-${index}`"
                type="button"
                :aria-label="`نمایش اسلاید ${formatNumber(index + 1)} از ${formatNumber(heroSlides.length)}`"
                :aria-current="currentImageIndex === index ? 'true' : undefined"
                class="flex h-11 w-11 items-center justify-center rounded-full cursor-pointer focus-visible:outline-2 focus-visible:outline-[#fff]"
                @click="setImage(index)">
                <span
                  aria-hidden="true"
                  class="block rounded-full transition-all motion-reduce:transition-none"
                  :class="currentImageIndex === index ? 'h-6 w-2 bg-brand-300' : 'h-2 w-2 bg-[#fff]/55 hover:bg-[#fff]/85'"></span>
              </button>

              <button
                type="button"
                aria-label="اسلاید بعدی"
                class="flex h-11 w-11 items-center justify-center rounded-full text-[#fff] cursor-pointer transition-colors hover:bg-[#fff]/15 focus-visible:outline-2 focus-visible:outline-[#fff] motion-reduce:transition-none"
                @click="
                  nextImage();
                  startAutoPlay();
                ">
                <v-icon icon="mdi-chevron-down" size="24" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>

        <!-- Accessible mobile/tablet slide controls -->
        <div v-if="hasMultipleHeroSlides" class="mt-6 flex items-center justify-center gap-1 lg:hidden">
          <button
            type="button"
            aria-label="اسلاید قبلی"
            class="flex h-11 w-11 items-center justify-center rounded-full bg-brand-900/60 text-[#fff] cursor-pointer hover:bg-brand-900/80 focus-visible:outline-2 focus-visible:outline-[#fff]"
            @click="
              prevImage();
              startAutoPlay();
            ">
            <v-icon icon="mdi-chevron-right" size="22" aria-hidden="true" />
          </button>

          <button
            v-for="(slide, index) in heroSlides"
            :key="`m-${slide.id ?? index}`"
            type="button"
            :aria-label="`نمایش اسلاید ${formatNumber(index + 1)} از ${formatNumber(heroSlides.length)}`"
            :aria-current="currentImageIndex === index ? 'true' : undefined"
            class="flex h-11 w-11 items-center justify-center rounded-full cursor-pointer focus-visible:outline-2 focus-visible:outline-[#fff]"
            @click="setImage(index)">
            <span
              aria-hidden="true"
              class="block rounded-full transition-all motion-reduce:transition-none"
              :class="currentImageIndex === index ? 'h-2 w-6 bg-brand-300' : 'h-2 w-2 bg-[#fff]/55'"></span>
          </button>

          <button
            type="button"
            aria-label="اسلاید بعدی"
            class="flex h-11 w-11 items-center justify-center rounded-full bg-brand-900/60 text-[#fff] cursor-pointer hover:bg-brand-900/80 focus-visible:outline-2 focus-visible:outline-[#fff]"
            @click="
              nextImage();
              startAutoPlay();
            ">
            <v-icon icon="mdi-chevron-left" size="22" aria-hidden="true" />
          </button>
        </div>
      </div>
    </section>

    <!-- Product Categories Section -->
    <HomePageCategories />

    <!-- Discounted Products Section -->
    <HomePageDiscounted />

    <!-- Promotional Cards Section -->
    <section class="page-container py-6 sm:py-10" aria-label="پیشنهادهای چیدمان">
      <div class="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div class="group relative flex min-h-[260px] flex-col justify-end overflow-hidden rounded-panel shadow-resting sm:min-h-[300px] lg:min-h-[340px]">
          <img
            src="/images/promo-workspace.jpg"
            alt="گلدان‌های رومیزی روی قفسه‌ی دفتر کار"
            loading="lazy"
            class="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100" />
          <div aria-hidden="true" class="absolute inset-0 bg-gradient-to-t from-brand-900/95 via-brand-900/65 to-brand-900/15"></div>
          <div class="relative z-10 p-6 sm:p-8">
            <span class="text-xs font-bold text-brand-200 sm:text-sm">#فضای_کاری</span>
            <h2 class="mt-2 text-2xl font-black leading-heading text-[#fff] sm:text-3xl">
              دفتر کار خود را<br />حرفه‌ای و خاص چیدمان کنید
            </h2>
            <NuxtLink
              to="/products"
              class="mt-5 inline-flex h-11 items-center gap-2 rounded-full bg-[#fff] px-5 text-sm font-bold text-brand-900 shadow-resting transition-colors hover:bg-brand-600 hover:text-[#fff] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#fff] motion-reduce:transition-none">
              مشاهده محصولات
              <v-icon icon="mdi-arrow-left" size="18" aria-hidden="true" />
            </NuxtLink>
          </div>
        </div>

        <div class="group relative flex min-h-[260px] flex-col justify-end overflow-hidden rounded-panel shadow-resting sm:min-h-[300px] lg:min-h-[340px]">
          <img
            src="/images/promo-home.jpg"
            alt="قفسه‌ی چوبی با گلدان و وسایل تزیینی در خانه"
            loading="lazy"
            class="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100" />
          <div aria-hidden="true" class="absolute inset-0 bg-gradient-to-t from-brand-900/95 via-brand-900/65 to-brand-900/15"></div>
          <div class="relative z-10 p-6 sm:p-8">
            <span class="text-xs font-bold text-brand-200 sm:text-sm">#دکوراسیون_منزل</span>
            <h2 class="mt-2 text-2xl font-black leading-heading text-[#fff] sm:text-3xl">
              روح زندگی در<br />جزئیات طراحی داخلی خانه
            </h2>
            <NuxtLink
              to="/products"
              class="mt-5 inline-flex h-11 items-center gap-2 rounded-full bg-[#fff] px-5 text-sm font-bold text-brand-900 shadow-resting transition-colors hover:bg-brand-600 hover:text-[#fff] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#fff] motion-reduce:transition-none">
              مشاهده محصولات
              <v-icon icon="mdi-arrow-left" size="18" aria-hidden="true" />
            </NuxtLink>
          </div>
        </div>
      </div>
    </section>

    <!-- Most-Viewed Products Section -->
    <HomePageBestselling />

    <!-- Truthful Features Strip -->
    <section class="page-container py-6 pb-10 sm:py-10 sm:pb-12" aria-label="اطلاعات خرید از مزین شاپ">
      <div class="grid grid-cols-1 gap-4 md:grid-cols-3 md:gap-6">
        <NuxtLink
          v-for="feature in features"
          :key="feature.to"
          :to="feature.to"
          class="group flex min-h-11 items-center gap-4 rounded-card border-[1px] border-brand-200 bg-brand-50 p-4 shadow-resting transition-shadow duration-300 hover:bg-[#fff] hover:shadow-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none">
          <div
            class="flex h-12 w-12 shrink-0 items-center justify-center rounded-input bg-[#fff] text-brand-600 shadow-resting transition-colors group-hover:bg-brand-600 group-hover:text-[#fff] motion-reduce:transition-none">
            <v-icon size="24" :icon="feature.icon" aria-hidden="true" />
          </div>
          <div class="min-w-0">
            <h3 class="text-sm font-bold text-stone-900 sm:text-base">{{ feature.title }}</h3>
            <p class="mt-0.5 text-xs leading-5 text-stone-600 sm:text-sm">{{ feature.text }}</p>
          </div>
        </NuxtLink>
      </div>
    </section>
  </div>
</template>
