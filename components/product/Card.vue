<script setup lang="ts">
// Product card. The whole card is one link; keep interactive controls out of it.
// Only the image inside animates on hover; the card shell stays completely stationary.
import { computed, ref } from "vue";
import { getCardPrice, type CardVariant } from "~/utils/pricing";
import { formatNumber } from "~/utils/format";

const FALLBACK_IMAGE = "/images/type-default.jpg";

const props = withDefaults(
  defineProps<{
    product: {
      id: number | string;
      title: string;
      image_urls?: string[] | null;
      product_variants?: CardVariant[] | null;
    };
    categoryName?: string;
    recommendation?: boolean;
    /** e.g. "تنها ۲ عدد باقی مانده"; hidden when the product is out of stock */
    lowStockText?: string;
    priority?: "high" | "auto" | "low";
    aspect?: "square" | "portrait";
  }>(),
  {
    priority: "auto",
    aspect: "square",
  }
);

const price = computed(() => getCardPrice(props.product.product_variants));
const outOfStock = computed(() => price.value === null || price.value.outOfStock);
const images = computed(() => props.product.image_urls ?? []);
const failedPrimary = ref(false);
const failedSecondary = ref(false);
const primarySrc = computed(() => (failedPrimary.value || !images.value[0] ? FALLBACK_IMAGE : images.value[0]));
const secondarySrc = computed(() => (failedSecondary.value || !images.value[1] ? FALLBACK_IMAGE : images.value[1]));

const aspectClass = computed(() => (props.aspect === "portrait" ? "aspect-[4/5]" : "aspect-square"));
</script>

<template>
  <NuxtLink
    :to="`/products/${product.id}`"
    class="group relative flex h-full flex-col overflow-hidden rounded-[20px] border border-brand-200/70 bg-[#fff] text-stone-800 shadow-resting transition-colors duration-300 hover:border-brand-400/80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none">
    <div class="p-2 pb-0">
      <figure class="relative overflow-hidden rounded-[14px] bg-brand-100/70" :class="aspectClass">
        <img
          :src="primarySrc"
          :alt="product.title"
          :loading="priority === 'high' ? 'eager' : 'lazy'"
          :fetchpriority="priority"
          decoding="async"
          class="h-full w-full object-cover transition-[transform,opacity] duration-700 ease-in-out group-hover:scale-110 motion-reduce:transition-none motion-reduce:group-hover:scale-100"
          :class="{ 'group-hover:opacity-0': images.length > 1, 'grayscale opacity-[0.6]': outOfStock }"
          @error="failedPrimary = true" />
        <img
          v-if="images.length > 1"
          :src="secondarySrc"
          alt=""
          aria-hidden="true"
          loading="lazy"
          decoding="async"
          class="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-0 transition-[transform,opacity] duration-500 ease-in-out group-hover:scale-110 group-hover:opacity-100 motion-reduce:transition-none motion-reduce:group-hover:scale-100"
          :class="{ grayscale: outOfStock }"
          @error="failedSecondary = true" />

        <span
          v-if="!outOfStock && price && price.percent > 0"
          class="absolute top-2.5 start-2.5 z-10 rounded-full bg-error px-2.5 py-0.5 text-xs font-bold leading-5 text-[#fff] tabular-nums">
          ٪{{ formatNumber(price.percent) }} تخفیف
        </span>

        <!-- out of stock: greyed image here, "ناموجود" in the price slot below -->
        <span
          v-if="!outOfStock && lowStockText"
          class="absolute bottom-2.5 start-2.5 z-10 rounded-full border border-warning/20 bg-[#fff]/92 px-2.5 py-0.5 text-xs font-bold leading-5 text-warning backdrop-blur-sm">
          {{ lowStockText }}
        </span>

        <div class="pointer-events-none absolute inset-x-0 bottom-3 z-10 hidden justify-center sm:flex">
          <span
            aria-hidden="true"
            class="inline-flex translate-y-2 items-center gap-1.5 rounded-full bg-[#fff]/92 px-3.5 py-1.5 text-xs font-bold text-brand-900 opacity-0 shadow-resting backdrop-blur-md transition-[transform,opacity] duration-[var(--dur-base)] ease-[var(--ease-editorial)] group-hover:translate-y-0 group-hover:opacity-100 motion-reduce:hidden">
            مشاهده جزئیات
            <v-icon icon="mdi-arrow-left" size="14" />
          </span>
        </div>
      </figure>
    </div>

    <div class="flex flex-1 flex-col gap-1.5 p-3 sm:p-4">
      <p
        v-if="recommendation"
        class="inline-flex w-fit items-center rounded-full bg-brand-100/80 px-2.5 py-0.5 text-xs font-bold leading-5 text-brand-700">
        پیشنهاد مزین‌شاپ
      </p>
      <p v-if="categoryName" class="truncate text-xs leading-5 text-stone-500">{{ categoryName }}</p>
      <h3
        class="line-clamp-2 min-h-[3.2rem] sm:min-h-[3.5rem] wrap-anywhere text-sm font-bold leading-7 text-stone-800 transition-colors duration-[var(--dur-fast)] group-hover:text-brand-700 motion-reduce:transition-none">
        {{ product.title }}
      </h3>
      <div class="mt-auto flex items-end justify-end border-t border-brand-100 pt-2.5">
        <UiPriceTag
          :price="price?.price ?? 0"
          :original-price="price?.isDiscounted ? price.originalPrice : null"
          :percent="price?.percent ?? 0"
          :out-of-stock="outOfStock"
          :show-percent="false" />
      </div>
    </div>
  </NuxtLink>
</template>
