<script setup lang="ts">
import { computed } from "vue";
import { formatNumber } from "~/utils/format";

const props = defineProps<{
  currentStep: 1 | 2 | 3;
}>();

const steps = computed(() => [
  { id: 1, label: "سبد خرید", to: "/shoppingcard", clickable: props.currentStep > 1 },
  { id: 2, label: "اطلاعات ارسال", to: "/userInfo", clickable: props.currentStep === 3 },
  { id: 3, label: "پرداخت (به‌زودی)", to: "", clickable: false },
]);
</script>

<template>
  <nav aria-label="مراحل خرید" class="mb-6">
    <ol class="flex flex-wrap items-center gap-2 sm:gap-3">
      <li v-for="(step, idx) in steps" :key="step.id" class="flex items-center gap-2">
        <NuxtLink
          v-if="step.clickable && step.to"
          :to="step.to"
          class="inline-flex min-h-11 items-center gap-2 rounded-full border-[1px] border-brand-200 bg-[#fff] px-3 text-xs font-bold text-brand-700 transition-colors hover:border-primary hover:bg-brand-50 focus-visible:outline-2 focus-visible:outline-primary sm:px-4 sm:text-sm motion-reduce:transition-none">
          <span class="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-100 text-xs font-bold text-brand-800">
            <v-icon icon="mdi-check" size="14" aria-hidden="true" />
          </span>
          <span>{{ step.label }}</span>
        </NuxtLink>

        <span
          v-else-if="step.id === currentStep"
          aria-current="step"
          class="inline-flex min-h-11 items-center gap-2 rounded-full border-[1px] border-primary bg-primary px-3 text-xs font-bold text-[#fff] shadow-resting sm:px-4 sm:text-sm">
          <span class="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#fff]/20 text-xs font-bold text-[#fff]">
            {{ formatNumber(step.id) }}
          </span>
          <span>{{ step.label }}</span>
        </span>

        <span
          v-else
          class="inline-flex min-h-11 items-center gap-2 rounded-full border-[1px] border-brand-200/80 bg-brand-50 px-3 text-xs font-bold text-stone-500 sm:px-4 sm:text-sm">
          <span class="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-stone-200 text-xs font-bold text-stone-600">
            {{ formatNumber(step.id) }}
          </span>
          <span>{{ step.label }}</span>
        </span>

        <v-icon
          v-if="idx < steps.length - 1"
          icon="mdi-chevron-left"
          size="18"
          class="hidden text-stone-400 sm:inline-flex"
          aria-hidden="true" />
      </li>
    </ol>
  </nav>
</template>
