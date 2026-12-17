<script setup lang="ts">
import { useId } from "vue";
import type { Attribute } from "~/stores/attributes";
import { setAttributeFilter, type ListingDraft, type ListingSort } from "~/utils/productListing";

const props = defineProps<{
  modelValue: ListingDraft;
  priceError?: string;
  priceHint: string;
  statsFailed: boolean;
  showAttributes: boolean;
  attributes: Attribute[];
  options: Record<number, string[]>;
  optionsStatus: "idle" | "loading" | "success" | "error";
}>();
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

function update(patch: Partial<ListingDraft>, commit = false) {
  const value = { ...props.modelValue, ...patch };
  emit("update:modelValue", value);
  if (commit) emit("commit", value);
}

function toggleAttribute(name: string, value: string, checked: boolean) {
  update({ filters: setAttributeFilter(props.modelValue.filters, name, value, checked) }, true);
}
</script>

<template>
  <div class="grid gap-5">
    <div>
      <label :for="id + '-sort'" class="mb-1.5 block text-sm font-bold text-brand-900">مرتب‌سازی</label>
      <div class="relative">
        <select
          :id="id + '-sort'"
          :value="modelValue.sort"
          class="listing-input w-full appearance-none ps-3 pe-9 text-sm"
          @change="update({ sort: ($event.target as HTMLSelectElement).value as ListingSort }, true)">
          <option v-for="option in sortOptions" :key="option.value" :value="option.value">{{ option.label }}</option>
        </select>
        <v-icon icon="mdi-chevron-down" size="18" class="pointer-events-none absolute end-3 top-1/2 -translate-y-1/2 text-brand-700" aria-hidden="true" />
      </div>
    </div>

    <fieldset class="min-w-0 border-t border-brand-200 pt-3">
      <legend class="pe-2 text-sm font-bold text-brand-900">بازهٔ قیمت (تومان)</legend>
      <div class="grid grid-cols-2 gap-2">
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
            class="listing-input mt-1 w-full min-w-0 px-2 text-end text-base"
            @input="update({ min: ($event.target as HTMLInputElement).value })"
            @change="update({ min: ($event.target as HTMLInputElement).value }, true)"
            @keydown.enter.prevent="$emit('commit', modelValue)" />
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
            class="listing-input mt-1 w-full min-w-0 px-2 text-end text-base"
            @input="update({ max: ($event.target as HTMLInputElement).value })"
            @change="update({ max: ($event.target as HTMLInputElement).value }, true)"
            @keydown.enter.prevent="$emit('commit', modelValue)" />
        </label>
      </div>
      <p :id="id + '-price-status'" class="mt-2 text-xs leading-body" :class="priceError ? 'text-error' : 'text-stone-600'" aria-live="polite">{{ priceError || priceHint }}</p>
      <button v-if="statsFailed" type="button" class="listing-text-button" @click="$emit('retryStats')">تلاش دوباره برای بازهٔ قیمت</button>
    </fieldset>

    <div v-if="showAttributes" class="border-t border-brand-200 pt-3" :aria-busy="optionsStatus === 'loading'">
      <p class="mb-1 text-sm font-bold text-brand-900">ویژگی‌های دسته</p>
      <p v-if="optionsStatus === 'loading'" class="text-xs text-stone-600" role="status">در حال دریافت ویژگی‌ها…</p>
      <template v-else-if="optionsStatus === 'error'">
        <p class="text-xs text-error" role="status">دریافت ویژگی‌های دسته انجام نشد.</p>
        <button type="button" class="listing-text-button" @click="$emit('retryOptions')">تلاش دوباره برای ویژگی‌ها</button>
      </template>
      <div v-else-if="attributes.length" class="divide-y divide-brand-200">
        <details v-for="attribute in attributes" :key="attribute.id" class="group">
          <summary class="listing-summary flex min-h-11 cursor-pointer items-center justify-between gap-2 rounded-control px-1 text-sm font-bold text-stone-800">
            <span class="wrap-anywhere">{{ attribute.name }}</span>
            <v-icon icon="mdi-chevron-down" class="shrink-0 group-open:rotate-180" size="18" aria-hidden="true" />
          </summary>
          <div class="pb-2">
            <label v-for="option in options[attribute.id]" :key="option" class="flex min-h-11 cursor-pointer items-center gap-2 rounded-control px-2 text-sm hover:bg-brand-100 focus-within:outline-2 focus-within:-outline-offset-2 focus-within:outline-primary">
              <input
                type="checkbox"
                class="size-4 shrink-0 accent-primary"
                :checked="Object.hasOwn(modelValue.filters, attribute.name) && modelValue.filters[attribute.name].includes(option)"
                @change="toggleAttribute(attribute.name, option, ($event.target as HTMLInputElement).checked)" />
              <span class="wrap-anywhere">{{ option }}</span>
            </label>
          </div>
        </details>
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
.listing-summary {
  list-style: none;
}
.listing-summary::-webkit-details-marker {
  display: none;
}
.listing-input:focus-visible,
.listing-text-button:focus-visible,
.listing-summary:focus-visible {
  outline: 2px solid var(--color-brand-600);
  outline-offset: 2px;
}
</style>
