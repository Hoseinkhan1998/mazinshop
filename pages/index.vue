<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, watch } from "vue";
import { useTypesStore } from "~/stores/types";
import { useProductStore } from "~/stores/products";
import { formatNumber } from "~/utils/format";
import { HERO_DEFAULT_IMAGE, resolveHeroSlides } from "~/utils/homePage";
import { business } from "~/config/business";
import {
  DEFAULT_OG_IMAGE,
  SITE_LOGO_URL,
  SITE_URL,
  buildCanonicalUrl,
  buildOrganizationJsonLd,
  buildWebSiteJsonLd,
} from "~/utils/seo";

useSeoMeta({
  title: "مزین شاپ | لوازم و متریال دکوراسیون خانه",
  description: "فروشگاه اینترنتی مزین شاپ؛ لوازم و متریال دکوراسیون خانه با طراحی مینیمال، ارسال مطمئن و ۷ روز کاری مهلت انصراف.",
  ogTitle: "مزین شاپ | لوازم و متریال دکوراسیون خانه",
  ogDescription: "فروشگاه اینترنتی مزین شاپ؛ لوازم و متریال دکوراسیون خانه با طراحی مینیمال و متریال گرم و ماندگار.",
  ogImage: DEFAULT_OG_IMAGE,
  ogUrl: buildCanonicalUrl("/"),
  ogType: "website",
});

const organizationJsonLd = buildOrganizationJsonLd({
  siteName: business.tradeName,
  url: SITE_URL,
  logoUrl: SITE_LOGO_URL,
  email: business.email || undefined,
  telephone: business.mobile || undefined,
});
const webSiteJsonLd = buildWebSiteJsonLd(business.tradeName, SITE_URL);

useHead({
  link: [
    { rel: "preload", as: "image", href: HERO_DEFAULT_IMAGE, fetchpriority: "high" },
    { rel: "canonical", href: buildCanonicalUrl("/") },
  ],
  script: [
    { type: "application/ld+json", innerHTML: JSON.stringify(organizationJsonLd) },
    { type: "application/ld+json", innerHTML: JSON.stringify(webSiteJsonLd) },
  ],
});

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
const totalTypesCount = computed(() => typesStore.types?.length || 0);
const formattedTypesCount = computed(() => formatNumber(totalTypesCount.value));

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

onMounted(() => {
  if (import.meta.client && window.matchMedia) {
    reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    prefersReducedMotion.value = reducedMotionQuery.matches;
    reducedMotionQuery.addEventListener("change", onReducedMotionChange);
  }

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
      class="relative flex min-h-[460px] w-full items-center overflow-hidden bg-brand-900 sm:min-h-[520px] lg:min-h-[580px] xl:min-h-[620px]"
      @mouseenter="handlePause"
      @mouseleave="handleResume"
      @focusin="handlePause"
      @focusout="handleResume"
      @touchstart.passive="onHeroTouchStart"
      @touchend.passive="onHeroTouchEnd">
      <!-- Full-bleed background <img> with eager LCP priority + subtle ambient drift -->
      <img
        :key="activeSlide?.id ?? 'default'"
        :src="activeSlide?.image || HERO_DEFAULT_IMAGE"
        :alt="activeSlide?.title || 'مزین شاپ'"
        loading="eager"
        fetchpriority="high"
        decoding="sync"
        class="hero-ken-burns absolute inset-0 h-full w-full object-cover"
        @error="markHeroImageFailed(activeSlide?.image)" />

      <!-- Warm dark scrim for strong text contrast -->
      <div
        aria-hidden="true"
        class="absolute inset-0 bg-gradient-to-l from-brand-900/92 via-brand-900/60 to-brand-900/18"></div>

      <!-- Content -->
      <div class="page-container relative z-10 w-full py-12 sm:py-16 lg:py-20">
        <div class="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
          <div class="min-w-0 pe-2 text-[#fff] sm:pe-0 lg:col-span-8">
            <span class="inline-flex items-center rounded-full border border-[#fff]/25 bg-brand-900/45 px-3.5 py-1 text-xs font-bold text-brand-100 backdrop-blur-sm">
              مجموعه منتخب دکوراسیون خانه
            </span>

            <h1 class="mt-4 text-2xl font-black leading-heading sm:text-4xl lg:text-5xl">
              {{ activeSlide?.title }}
            </h1>
            <p class="mt-4 max-w-xl text-sm leading-body text-brand-50/90 sm:text-base">
              {{ activeSlide?.subtitle }}
            </p>

            <div class="mt-6 flex flex-wrap items-center gap-3">
              <NuxtLink
                :to="activeSlide?.ctaTo || '/products'"
                class="press-scale inline-flex h-12 items-center gap-2 rounded-full bg-[#fff] px-6 text-sm font-bold text-brand-900 shadow-overlay transition-colors hover:bg-brand-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#fff] motion-reduce:transition-none">
                <span>همین حالا خرید کنید</span>
                <v-icon icon="mdi-arrow-left" size="20" aria-hidden="true" />
              </NuxtLink>

              <NuxtLink
                to="/products?discounted=1"
                class="press-scale inline-flex h-12 items-center gap-2 rounded-full border border-[#fff]/35 bg-brand-900/45 px-6 text-sm font-bold text-[#fff] backdrop-blur-md transition-colors hover:bg-[#fff]/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#fff] motion-reduce:transition-none">
                <span>پیشنهادهای تخفیفی</span>
              </NuxtLink>
            </div>

            <div class="mt-8 flex flex-wrap items-end gap-x-6 gap-y-3 border-s-2 border-brand-400 ps-4">
              <div v-if="totalProductsCount > 0" class="flex flex-col">
                <span class="text-xl font-black leading-none text-[#fff] tabular-nums sm:text-2xl">{{ formattedProductCount }}</span>
                <span class="mt-1.5 text-xs font-bold leading-5 text-brand-100/90">تنوع کالا</span>
              </div>
              <div v-if="totalTypesCount > 0" class="flex flex-col">
                <span class="text-xl font-black leading-none text-[#fff] tabular-nums sm:text-2xl">{{ formattedTypesCount }}</span>
                <span class="mt-1.5 text-xs font-bold leading-5 text-brand-100/90">دسته‌بندی فعال</span>
              </div>
              <div class="text-xs font-bold leading-5 text-brand-100/90 sm:border-s sm:border-[#fff]/25 sm:ps-6">
                ارسال ایمن به سراسر کشور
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

    <!-- Editorial Marquee Ribbon -->
    <HomePageMarquee />

    <!-- Product Categories Section -->
    <HomePageCategories />

    <!-- Featured Editor's Spotlight -->
    <HomePageSpotlight />

    <!-- Discounted Products Section -->
    <HomePageDiscounted />

    <!-- Editorial Bento Room-Inspiration Grid -->
    <HomePageBentoShowcase />

    <!-- Most-Viewed Products Section -->
    <HomePageBestselling />

    <!-- Journal & Articles Teaser -->
    <HomePageJournalTeaser />

    <!-- Closing Editorial Trust & CTA Band -->
    <HomePageClosingCta />
  </div>
</template>
