<script setup lang="ts">
import { computed, onBeforeUnmount, ref, useId, watch } from "vue";
import type { Attribute } from "~/stores/attributes";
import { formatNumber, formatToman } from "~/utils/format";
import {
  clampSliderRange,
  computeSliderStep,
  formatPriceInput,
  parsePrice,
  setAttributeFilter,
  type ListingDraft,
  type ListingSort,
  type PriceBounds,
} from "~/utils/productListing";

const props = withDefaults(
  defineProps<{
    modelValue: ListingDraft;
    priceError?: string;
    priceHint: string;
    priceBounds: PriceBounds;
    statsFailed: boolean;
    showAttributes: boolean;
    attributes: Attribute[];
    options: Record<number, string[]>;
    optionsStatus: "idle" | "loading" | "success" | "error";
    hideSort?: boolean;
  }>(),
  {
    hideSort: false,
  }
);

const emit = defineEmits<{
  "update:modelValue": [value: ListingDraft];
  commit: [value: ListingDraft];
  retryStats: [];
  retryOptions: [];
}>();

const id = useId();
const sortOptions: { value: ListingSort; label: string }[] = [
  { value: "newest", label: "جدیدترین" },
  { value: "priceAsc", label: "ارزان‌ترین" },
  { value: "priceDesc", label: "گران‌ترین" },
];

const sliderStep = computed(() =>
  props.priceBounds.valid ? computeSliderStep(props.priceBounds.min, props.priceBounds.max) : 1000
);

const sliderRange = computed<[number, number]>(() => {
  if (!props.priceBounds.valid) return [0, 0];
  const parsedMin = parsePrice(props.modelValue.min);
  const parsedMax = parsePrice(props.modelValue.max);
  return clampSliderRange(
    typeof parsedMin === "number" ? parsedMin : props.priceBounds.min,
    typeof parsedMax === "number" ? parsedMax : props.priceBounds.max,
    props.priceBounds.min,
    props.priceBounds.max
  );
});

const openAttrIds = ref<Set<number>>(new Set());

watch(
  () => [props.attributes, props.modelValue.filters] as const,
  ([attrs, filters]) => {
    const next = new Set(openAttrIds.value);
    if (attrs.length > 0 && next.size === 0) {
      next.add(attrs[0]!.id);
    }
    for (const attr of attrs) {
      if (Object.hasOwn(filters, attr.name) && filters[attr.name]?.length) {
        next.add(attr.id);
      }
    }
    openAttrIds.value = next;
  },
  { immediate: true }
);

function isAttrOpen(attrId: number): boolean {
  return openAttrIds.value.has(attrId);
}

function toggleAttrAccordion(attrId: number) {
  const next = new Set(openAttrIds.value);
  if (next.has(attrId)) next.delete(attrId);
  else next.add(attrId);
  openAttrIds.value = next;
}

function selectedOptionCount(attrName: string): number {
  return Object.hasOwn(props.modelValue.filters, attrName) ? props.modelValue.filters[attrName]?.length ?? 0 : 0;
}

let priceCommitTimer: ReturnType<typeof setTimeout> | null = null;

function clearPriceCommitTimer() {
  if (priceCommitTimer !== null) {
    clearTimeout(priceCommitTimer);
    priceCommitTimer = null;
  }
}

onBeforeUnmount(() => {
  clearPriceCommitTimer();
});

function update(patch: Partial<ListingDraft>, commit = false) {
  if (commit) clearPriceCommitTimer();
  const value = { ...props.modelValue, ...patch };
  emit("update:modelValue", value);
  if (commit) emit("commit", value);
}

function onPriceInput(field: "min" | "max", event: Event) {
  const input = event.target as HTMLInputElement;
  const formatted = formatPriceInput(input.value);
  if (input.value !== formatted) {
    input.value = formatted;
  }
  const nextValue = { ...props.modelValue, [field]: formatted };
  emit("update:modelValue", nextValue);

  clearPriceCommitTimer();
  priceCommitTimer = setTimeout(() => {
    priceCommitTimer = null;
    emit("commit", nextValue);
  }, 450);
}

function onPriceCommitNow(field: "min" | "max", event: Event) {
  const input = event.target as HTMLInputElement;
  const formatted = formatPriceInput(input.value);
  if (input.value !== formatted) {
    input.value = formatted;
  }
  update({ [field]: formatted }, true);
}

function normalizeSliderBound(range: number[], commit: boolean) {
  if (!props.priceBounds.valid || range.length < 2) return;
  const [lo, hi] = clampSliderRange(
    Number(range[0]),
    Number(range[1]),
    props.priceBounds.min,
    props.priceBounds.max
  );
  update(
    {
      min: lo <= props.priceBounds.min ? "" : formatNumber(lo),
      max: hi >= props.priceBounds.max ? "" : formatNumber(hi),
    },
    commit
  );
}

function toggleAttribute(name: string, value: string, checked: boolean) {
  update({ filters: setAttributeFilter(props.modelValue.filters, name, value, checked) }, true);
}
</script>

<template>
  <div class="grid gap-5">
    <!-- Animated Sort Segmented Pills -->
    <div v-if="!hideSort">
      <p :id="id + '-sort-label'" class="mb-2 text-sm font-bold text-brand-900">مرتب‌سازی</p>
      <div
        role="radiogroup"
        :aria-labelledby="id + '-sort-label'"
        class="grid grid-cols-3 gap-1 rounded-[14px] border border-brand-200 bg-brand-100/70 p-1">
        <button
          v-for="option in sortOptions"
          :key="option.value"
          type="button"
          role="radio"
          :aria-checked="modelValue.sort === option.value"
          class="min-h-11 rounded-[10px] px-2 text-xs font-bold cursor-pointer transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-primary motion-reduce:transition-none"
          :class="
            modelValue.sort === option.value
              ? 'bg-brand-900 text-[#fff] shadow-resting'
              : 'text-stone-700 hover:text-brand-900'
          "
          @click="update({ sort: option.value }, true)">
          {{ option.label }}
        </button>
      </div>
    </div>

    <!-- Discounted-only Switch -->
    <div class="flex min-h-11 items-center justify-between gap-3 rounded-[14px] border border-brand-200/80 bg-[#fff] px-3.5 py-2">
      <label :for="id + '-discounted'" class="cursor-pointer text-sm font-bold text-brand-900">
        فقط تخفیف‌دارها
      </label>
      <v-switch
        :id="id + '-discounted'"
        :model-value="modelValue.discounted"
        color="primary"
        density="compact"
        hide-details
        inset
        aria-label="فقط کالاهای تخفیف‌دار"
        @update:model-value="(val) => update({ discounted: Boolean(val) }, true)" />
    </div>

    <!-- Price Range Slider + Synchronized Numeric Inputs -->
    <fieldset class="min-w-0 border-t border-brand-200 pt-4">
      <legend class="pe-2 text-sm font-bold text-brand-900">بازهٔ قیمت (تومان)</legend>

      <div v-if="priceBounds.valid" class="mt-2">
        <div class="mb-1 flex items-center justify-between gap-2 text-xs font-bold text-brand-800 tabular-nums">
          <span>از {{ formatToman(sliderRange[0]) }}</span>
          <span>تا {{ formatToman(sliderRange[1]) }}</span>
        </div>

        <v-range-slider
          :model-value="sliderRange"
          :min="priceBounds.min"
          :max="priceBounds.max"
          :step="sliderStep"
          color="primary"
          track-color="brand-200"
          strict
          thumb-size="18"
          track-size="4"
          hide-details
          class="touch-pan-y px-1"
          aria-label="انتخاب بازه قیمت"
          @update:model-value="(val) => normalizeSliderBound(val as number[], false)"
          @end="(val) => normalizeSliderBound(val as number[], true)" />
      </div>

      <div class="mt-3 grid grid-cols-2 gap-2.5">
        <label class="min-w-0 text-xs font-bold text-stone-700">
          حداقل قیمت
          <input
            :value="modelValue.min"
            type="text"
            inputmode="numeric"
            dir="ltr"
            placeholder="بدون حداقل"
            :aria-invalid="Boolean(priceError)"
            :aria-describedby="id + '-price-status'"
            class="listing-input mt-1 w-full min-w-0 px-2.5 text-end text-sm tabular-nums"
            @input="onPriceInput('min', $event)"
            @change="onPriceCommitNow('min', $event)"
            @keydown.enter.prevent="onPriceCommitNow('min', $event)" />
        </label>
        <label class="min-w-0 text-xs font-bold text-stone-700">
          حداکثر قیمت
          <input
            :value="modelValue.max"
            type="text"
            inputmode="numeric"
            dir="ltr"
            placeholder="بدون حداکثر"
            :aria-invalid="Boolean(priceError)"
            :aria-describedby="id + '-price-status'"
            class="listing-input mt-1 w-full min-w-0 px-2.5 text-end text-sm tabular-nums"
            @input="onPriceInput('max', $event)"
            @change="onPriceCommitNow('max', $event)"
            @keydown.enter.prevent="onPriceCommitNow('max', $event)" />
        </label>
      </div>
      <p :id="id + '-price-status'" class="mt-2 text-xs leading-body" :class="priceError ? 'text-error' : 'text-stone-600'" aria-live="polite">
        {{ priceError || priceHint }}
      </p>
      <button v-if="statsFailed" type="button" class="listing-text-button" @click="$emit('retryStats')">
        تلاش دوباره برای بازهٔ قیمت
      </button>
    </fieldset>

    <!-- Smooth Animated Attribute Accordions -->
    <div v-if="showAttributes" class="border-t border-brand-200 pt-4" :aria-busy="optionsStatus === 'loading'">
      <p class="mb-2 text-sm font-bold text-brand-900">ویژگی‌های دسته</p>
      <p v-if="optionsStatus === 'loading'" class="text-xs text-stone-600" role="status">در حال دریافت ویژگی‌ها…</p>
      <template v-else-if="optionsStatus === 'error'">
        <p class="text-xs text-error" role="status">دریافت ویژگی‌های دسته انجام نشد.</p>
        <button type="button" class="listing-text-button" @click="$emit('retryOptions')">تلاش دوباره برای ویژگی‌ها</button>
      </template>
      <div v-else-if="attributes.length" class="divide-y divide-brand-200/80">
        <div v-for="attribute in attributes" :key="attribute.id" class="py-1">
          <button
            type="button"
            :aria-expanded="isAttrOpen(attribute.id)"
            :aria-controls="`${id}-attr-${attribute.id}`"
            class="flex min-h-11 w-full cursor-pointer items-center justify-between gap-2 rounded-control px-1.5 text-sm font-bold text-stone-800 transition-colors hover:bg-brand-100/70 focus-visible:outline-2 focus-visible:outline-primary"
            @click="toggleAttrAccordion(attribute.id)">
            <span class="flex min-w-0 items-center gap-2">
              <span class="wrap-anywhere">{{ attribute.name }}</span>
              <span
                v-if="selectedOptionCount(attribute.name) > 0"
                class="rounded-full bg-brand-200/80 px-2 py-0.5 text-xs font-bold text-brand-900 tabular-nums">
                {{ formatNumber(selectedOptionCount(attribute.name)) }}
              </span>
            </span>
            <v-icon
              icon="mdi-chevron-down"
              size="18"
              aria-hidden="true"
              class="shrink-0 transition-transform duration-300 ease-[var(--ease-editorial)] motion-reduce:transition-none"
              :class="isAttrOpen(attribute.id) ? 'rotate-180' : ''" />
          </button>

          <v-expand-transition>
            <div v-show="isAttrOpen(attribute.id)" :id="`${id}-attr-${attribute.id}`" class="pb-2 pt-1">
              <label
                v-for="option in options[attribute.id]"
                :key="option"
                class="flex min-h-11 cursor-pointer items-center gap-2.5 rounded-control px-2 text-sm text-stone-700 transition-colors hover:bg-brand-100 focus-within:outline-2 focus-within:-outline-offset-2 focus-within:outline-primary">
                <input
                  type="checkbox"
                  class="size-4 shrink-0 accent-primary"
                  :checked="Object.hasOwn(modelValue.filters, attribute.name) && modelValue.filters[attribute.name].includes(option)"
                  @change="toggleAttribute(attribute.name, option, ($event.target as HTMLInputElement).checked)" />
                <span class="wrap-anywhere">{{ option }}</span>
              </label>
            </div>
          </v-expand-transition>
        </div>
      </div>
      <p v-else class="text-xs text-stone-600">گزینه‌ای برای فیلتر این دسته در دسترس نیست.</p>
    </div>
  </div>
</template>

<style scoped>
.listing-input {
  min-height: 44px;
  border: 1px solid var(--color-brand-300);
  border-radius: var(--radius-control);
  background: white;
  color: var(--color-stone-800);
}
.listing-input::placeholder {
  color: var(--color-stone-600);
  font-size: 0.75rem;
}
.listing-input[aria-invalid="true"] {
  border-color: var(--color-error);
}
.listing-text-button {
  min-height: 44px;
  border-radius: var(--radius-control);
  padding-inline: 0.25rem;
  color: var(--color-brand-700);
  font-size: 0.875rem;
  text-decoration: underline;
}
</style>
