<script setup lang="ts">
// Product card. The whole card is one link; keep interactive controls out of it.
import { computed, ref } from "vue";
import { getCardPrice, type CardVariant } from "~/utils/pricing";
import { formatNumber } from "~/utils/format";

const FALLBACK_IMAGE = "/images/type-default.jpg";

const props = defineProps<{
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
}>();

const price = computed(() => getCardPrice(props.product.product_variants));
const outOfStock = computed(() => price.value === null || price.value.outOfStock);
const images = computed(() => props.product.image_urls ?? []);
const failedPrimary = ref(false);
const failedSecondary = ref(false);
const primarySrc = computed(() => (failedPrimary.value || !images.value[0] ? FALLBACK_IMAGE : images.value[0]));
const secondarySrc = computed(() => (failedSecondary.value || !images.value[1] ? FALLBACK_IMAGE : images.value[1]));
</script>

<template>
  <NuxtLink
    :to="`/products/${product.id}`"
    class="group relative flex h-full flex-col overflow-hidden rounded-card border-[1px] border-brand-200 bg-[#fff] text-stone-800 shadow-resting transition-shadow duration-300 hover:shadow-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none">
    <!-- animated corner accents -->
    <span
      aria-hidden="true"
      class="pointer-events-none absolute top-0 start-0 z-10 h-1/4 w-1/4 rounded-ss-card rounded-ee-card border-t-[2px] border-s-[2px] border-brand-400 transition-all duration-500 ease-out group-hover:h-full group-hover:w-full group-hover:rounded-card motion-reduce:transition-none"></span>
    <span
      aria-hidden="true"
      class="pointer-events-none absolute bottom-0 end-0 z-10 h-1/4 w-1/4 rounded-ee-card rounded-ss-card border-b-[2px] border-e-[2px] border-brand-400 transition-all duration-500 ease-out group-hover:h-full group-hover:w-full group-hover:rounded-card motion-reduce:transition-none"></span>

    <figure class="relative aspect-square overflow-hidden bg-stone-100">
      <img
        :src="primarySrc"
        :alt="product.title"
        loading="lazy"
        decoding="async"
        class="h-full w-full object-cover transition duration-700 ease-in-out group-hover:scale-110 motion-reduce:transition-none motion-reduce:group-hover:scale-100"
        :class="{ 'group-hover:opacity-0': images.length > 1, 'grayscale opacity-[0.6]': outOfStock }"
        @error="failedPrimary = true" />
      <!-- Tailwind's hover variants only apply on hover-capable devices -->
      <img
        v-if="images.length > 1"
        :src="secondarySrc"
        alt=""
        aria-hidden="true"
        loading="lazy"
        decoding="async"
        class="absolute inset-0 h-full w-full object-cover opacity-[0] transition duration-500 ease-in-out group-hover:scale-110 group-hover:opacity-100 motion-reduce:transition-none motion-reduce:group-hover:scale-100"
        :class="{ grayscale: outOfStock }"
        @error="failedSecondary = true" />

      <span v-if="!outOfStock && price && price.percent > 0" class="absolute top-3 start-3 z-10 rounded-full bg-error px-3 text-xs font-bold leading-6">
        ٪{{ formatNumber(price.percent) }} تخفیف
      </span>
      <!-- out of stock: greyed image here, "ناموجود" in the price slot below -->
      <span v-if="!outOfStock && lowStockText"class="absolute bottom-2 start-2 rounded-full bg-[#fff]/90 px-3 text-xs font-bold leading-6 text-warning">{{ lowStockText }}</span>
    </figure>

    <div class="flex flex-1 flex-col gap-1 p-3">
      <p v-if="recommendation" class="text-xs font-bold leading-5 text-brand-700">پیشنهاد فروشگاه</p>
      <h3 class="line-clamp-2 h-14 wrap-anywhere text-sm font-bold leading-7">{{ product.title }}</h3>
      <p v-if="categoryName" class="truncate text-xs leading-5 text-stone-500">دسته بندی: {{ categoryName }}</p>
      <div class="mt-auto flex min-h-12 items-end justify-end">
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
