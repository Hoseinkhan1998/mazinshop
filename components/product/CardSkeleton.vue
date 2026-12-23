<script setup lang="ts">
// Same boxes as ProductCard (inset image frame, 2-line title, category, hairline divider, price) so loading causes no layout shift.
withDefaults(
  defineProps<{
    withCategory?: boolean;
    aspect?: "square" | "portrait";
  }>(),
  {
    withCategory: false,
    aspect: "square",
  }
);
</script>

<template>
  <div class="flex h-full flex-col overflow-hidden rounded-[18px] border border-brand-200/85 bg-[#fff] shadow-resting" aria-hidden="true">
    <div class="p-2 pb-0">
      <div
        class="animate-pulse rounded-[14px] bg-brand-100/80 motion-reduce:animate-none"
        :class="aspect === 'portrait' ? 'aspect-[4/5]' : 'aspect-square'"></div>
    </div>
    <div class="flex flex-1 flex-col gap-1.5 p-3 sm:p-4">
      <div v-if="withCategory" class="flex h-5 items-center">
        <div class="h-3 w-1/3 animate-pulse rounded bg-brand-100/80 motion-reduce:animate-none"></div>
      </div>
      <div class="flex min-h-[2.75rem] sm:min-h-[3.25rem] flex-col justify-center gap-2.5">
        <div class="h-3.5 w-full animate-pulse rounded bg-brand-100/80 motion-reduce:animate-none"></div>
        <div class="h-3.5 w-2/3 animate-pulse rounded bg-brand-100/80 motion-reduce:animate-none"></div>
      </div>
      <div class="mt-auto flex items-end justify-end border-t border-brand-100 pt-2.5">
        <div class="h-6 w-1/2 animate-pulse rounded bg-brand-100/80 motion-reduce:animate-none"></div>
      </div>
    </div>
  </div>
</template>
