<script setup lang="ts">
import { formatNumber } from "~/utils/format";

const props = withDefaults(
  defineProps<{
    modelValue: number;
    min?: number;
    max?: number;
    disabled?: boolean;
    /** accessible name of the control group */
    label?: string;
  }>(),
  { min: 1, max: Number.POSITIVE_INFINITY, disabled: false, label: "تعداد" },
);
const emit = defineEmits<{ "update:modelValue": [value: number] }>();

const set = (value: number) => emit("update:modelValue", Math.min(props.max, Math.max(props.min, value)));

const buttonClass =
  "flex h-11 w-11 items-center justify-center rounded-input text-primary cursor-pointer hover:bg-brand-100 focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-default disabled:text-stone-300 disabled:hover:bg-transparent";
</script>

<template>
  <div role="group" :aria-label="label" class="inline-flex items-center rounded-input border-[1px] border-brand-200 bg-[#fff]">
    <button type="button" :class="buttonClass" aria-label="افزایش تعداد" :disabled="disabled || modelValue >= max" @click="set(modelValue + 1)">
      <v-icon icon="mdi-plus" size="20" aria-hidden="true" />
    </button>
    <span class="min-w-10 text-center font-bold" :class="{ 'text-stone-400': disabled }" aria-live="polite">{{ formatNumber(modelValue) }}</span>
    <button type="button" :class="buttonClass" aria-label="کاهش تعداد" :disabled="disabled || modelValue <= min" @click="set(modelValue - 1)">
      <v-icon icon="mdi-minus" size="20" aria-hidden="true" />
    </button>
  </div>
</template>
