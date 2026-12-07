<script setup lang="ts">
// Same boxes as ProductCard (square image, 2-line title, category, price) so loading causes no layout shift.
withDefaults(defineProps<{ withCategory?: boolean }>(), { withCategory: false });
</script>

<template>
  <div class="flex h-full flex-col overflow-hidden rounded-card border-[1px] border-brand-200 bg-[#fff] shadow-resting" aria-hidden="true">
    <div class="aspect-square animate-pulse bg-stone-200 motion-reduce:animate-none"></div>
    <div class="flex flex-1 flex-col gap-1 p-3">
      <div class="flex h-14 flex-col justify-center gap-3">
        <div class="h-3 w-full animate-pulse rounded bg-stone-200 motion-reduce:animate-none"></div>
        <div class="h-3 w-2/3 animate-pulse rounded bg-stone-200 motion-reduce:animate-none"></div>
      </div>
      <div v-if="withCategory" class="flex h-5 items-center">
        <div class="h-3 w-1/3 animate-pulse rounded bg-stone-200 motion-reduce:animate-none"></div>
      </div>
      <div class="mt-auto flex min-h-12 items-end justify-end">
        <div class="h-5 w-1/2 animate-pulse rounded bg-stone-200 motion-reduce:animate-none"></div>
      </div>
    </div>
  </div>
</template>
