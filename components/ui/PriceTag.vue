<script setup lang="ts">
// Shows prices only. Values come from utils/pricing.ts; nothing is calculated here.
import { computed } from "vue";
import { formatNumber } from "~/utils/format";

const props = withDefaults(
  defineProps<{
    /** payable price in toman */
    price: number;
    /** price before discount; struck through when higher than `price` */
    originalPrice?: number | null;
    /** discount percent, 0 = none */
    percent?: number;
    outOfStock?: boolean;
    size?: "sm" | "md" | "lg";
    showPercent?: boolean;
  }>(),
  { originalPrice: null, percent: 0, outOfStock: false, size: "md", showPercent: true },
);

const SIZES = {
  sm: { price: "text-sm", original: "text-xs" },
  md: { price: "text-lg", original: "text-xs" },
  lg: { price: "text-2xl", original: "text-sm" },
} as const;

const classes = computed(() => SIZES[props.size]);
const priceText = computed(() => formatNumber(props.price));
// billions would not fit a two-column mobile card at the md size
const priceClass = computed(() => (props.size === "md" && priceText.value.length > 11 ? "text-sm" : classes.value.price));
const showOriginal = computed(() => props.originalPrice !== null && props.originalPrice > props.price);
const showBadge = computed(() => props.showPercent && props.percent > 0);
</script>

<template>
  <div class="flex min-w-0 max-w-full flex-col items-end gap-0.5">
    <span v-if="outOfStock" class="font-bold text-stone-500" :class="classes.price">ناموجود</span>
    <template v-else>
      <div v-if="showOriginal || showBadge" class="flex flex-wrap items-center justify-end gap-2">
        <span v-if="showBadge" class="rounded-full bg-error px-2 text-xs font-bold leading-5 text-[#fff] tabular-nums">٪{{ formatNumber(percent) }}<span class="sr-only"> تخفیف</span></span>
        <del v-if="showOriginal" class="text-stone-500 tabular-nums" :class="classes.original"><span class="sr-only">قیمت قبل: </span>{{ formatNumber(originalPrice) }}</del>
      </div>
      <!-- the number never breaks between digits; only the unit may wrap -->
      <span class="max-w-full text-end font-black text-primary tabular-nums" :class="priceClass"><span class="whitespace-nowrap">{{ priceText }}</span> <span class="text-xs font-bold">تومان</span></span>
    </template>
  </div>
</template>
