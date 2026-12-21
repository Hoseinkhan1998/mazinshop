<script setup lang="ts">
import { computed, ref } from "vue";
import { useTypesStore } from "~/stores/types";
import { useSectionPriority } from "~/composables/useSectionPriority";
import { formatNumber } from "~/utils/format";
import {
  TYPE_DEFAULT_IMAGE,
  pickSpotlightProduct,
  resolveSafeImage,
  type HomeDiscountApiItem,
} from "~/utils/homePage";

const typesStore = useTypesStore();
const sectionRef = ref<HTMLElement | null>(null);
const item = ref<HomeDiscountApiItem | null>(null);

const { status } = useSectionPriority(
  sectionRef,
  async (signal) => {
    const response = await fetch("/api/home/discounted", { signal });
    if (!response.ok) {
      throw new Error(`Failed to fetch spotlight (${response.status})`);
    }
    const payload = (await response.json()) as { products?: HomeDiscountApiItem[]; data?: HomeDiscountApiItem[] };
    item.value = pickSpotlightProduct(payload?.products ?? payload?.data);
    return item.value;
  },
  { id: "home:spotlight", initialPriority: 2 }
);

const categoryName = computed(() => {
  const typeId = item.value?.type_id;
  if (!typeId) return "";
  return typesStore.types.find((t) => t.id === typeId)?.typename ?? "";
});

const hasDiscount = computed(
  () =>
    Boolean(item.value) &&
    Number(item.value!.discountPercent ?? 0) > 0 &&
    Number(item.value!.oldPrice ?? 0) > Number(item.value!.newPrice ?? 0)
);

const imageSrc = computed(() => resolveSafeImage(item.value?.image, TYPE_DEFAULT_IMAGE));
</script>

<template>
  <div ref="sectionRef">
    <section
      v-if="status === 'loading' || (status === 'ready' && item)"
      class="page-container py-6 sm:py-10"
      aria-label="انتخاب ویژه مزین‌شاپ">
    <!-- Loading skeleton -->
    <div
      v-if="status === 'loading'"
      aria-busy="true"
      class="grid grid-cols-1 items-center gap-6 overflow-hidden rounded-[28px] border border-brand-200/70 bg-brand-50 p-4 sm:p-6 lg:grid-cols-12 lg:gap-10 lg:p-8">
      <div class="aspect-square animate-pulse rounded-[22px] bg-brand-100/80 lg:col-span-6 motion-reduce:animate-none"></div>
      <div class="flex flex-col gap-4 lg:col-span-6">
        <div class="h-6 w-32 animate-pulse rounded-full bg-brand-100/80 motion-reduce:animate-none"></div>
        <div class="h-9 w-3/4 animate-pulse rounded bg-brand-100/80 motion-reduce:animate-none"></div>
        <div class="h-5 w-1/2 animate-pulse rounded bg-brand-100/80 motion-reduce:animate-none"></div>
        <div class="h-10 w-44 animate-pulse rounded bg-brand-100/80 motion-reduce:animate-none"></div>
        <div class="h-12 w-48 animate-pulse rounded-full bg-brand-100/80 motion-reduce:animate-none"></div>
      </div>
    </div>

    <!-- Editorial 50/50 Showcase -->
    <div
      v-else-if="status === 'ready' && item"
      v-reveal
      class="grid grid-cols-1 items-center gap-6 overflow-hidden rounded-[28px] border border-brand-200/80 bg-brand-50 p-4 shadow-resting sm:p-6 lg:grid-cols-12 lg:gap-10 lg:p-8">
      <div class="lg:col-span-6">
        <div class="relative overflow-hidden rounded-[22px] bg-brand-100/70">
          <UiSmartImage
            :src="imageSrc"
            :alt="item.title"
            :fallback="TYPE_DEFAULT_IMAGE"
            priority="auto"
            aspect-class="aspect-[4/3] lg:aspect-square"
            class="w-full" />

          <span
            v-if="hasDiscount"
            class="absolute top-3.5 start-3.5 z-10 rounded-full bg-error px-3 py-1 text-xs font-bold text-[#fff] shadow-resting tabular-nums">
            ٪{{ formatNumber(item.discountPercent) }} تخفیف ویژه
          </span>
        </div>
      </div>

      <div class="flex flex-col items-start lg:col-span-6 lg:pe-4">
        <span class="inline-flex items-center rounded-full border border-brand-200 bg-[#fff] px-3.5 py-1 text-xs font-bold text-brand-700">
          انتخاب ویژه مزین‌شاپ
        </span>

        <h2 class="mt-4 text-2xl font-black leading-heading text-stone-900 sm:text-3xl lg:text-4xl">
          {{ item.title }}
        </h2>

        <p class="mt-3 text-sm leading-body text-stone-600 sm:text-base">
          {{ categoryName ? `از مجموعه ${categoryName} — آماده ارسال با بسته‌بندی مطمئن` : "آماده ارسال با بسته‌بندی دقیق و مطمئن از مزین‌شاپ" }}
        </p>

        <div class="mt-5">
          <UiPriceTag
            :price="item.newPrice"
            :original-price="hasDiscount ? item.oldPrice : null"
            :percent="item.discountPercent"
            size="lg"
            :show-percent="true" />
        </div>

        <div class="mt-6 flex w-full flex-wrap items-center gap-4 sm:w-auto">
          <NuxtLink
            :to="`/products/${item.id}`"
            class="press-scale inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-brand-700 px-6 text-sm font-bold text-[#fff] shadow-resting transition-colors hover:bg-brand-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:w-auto motion-reduce:transition-none">
            <span>مشاهده و بررسی کالا</span>
            <v-icon icon="mdi-arrow-left" size="18" aria-hidden="true" />
          </NuxtLink>

          <NuxtLink
            to="/products?discounted=1"
            class="link-underline inline-flex min-h-11 items-center gap-1.5 text-sm font-bold text-brand-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
            <span>همه تخفیف‌ها</span>
            <v-icon icon="mdi-chevron-left" size="18" aria-hidden="true" />
          </NuxtLink>
        </div>
      </div>
    </div>
    </section>
  </div>
</template>
