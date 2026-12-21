<script setup lang="ts">
const items = [
  "طراحی مینیمال برای خانه ایرانی",
  "متریال گرم و ماندگار",
  "بسته‌بندی دقیق و ارسال مطمئن",
  "۷ روز کاری مهلت انصراف",
  "پاسخ‌گویی شفاف پیش از خرید",
];
</script>

<template>
  <section
    aria-label="ویژگی‌های مزین شاپ"
    class="overflow-hidden border-y border-brand-200 bg-brand-100/90 py-3 text-brand-800 sm:py-3.5"
    dir="ltr">
    <div class="marquee-track flex w-max items-center">
      <div class="flex shrink-0 items-center gap-6 px-3 sm:gap-8 sm:px-4" dir="rtl">
        <template v-for="(item, idx) in items" :key="`m1-${idx}`">
          <span class="whitespace-nowrap text-xs font-bold tracking-normal sm:text-sm">{{ item }}</span>
          <span aria-hidden="true" class="text-xs text-brand-400">◆</span>
        </template>
      </div>
      <div aria-hidden="true" class="flex shrink-0 items-center gap-6 px-3 sm:gap-8 sm:px-4" dir="rtl">
        <template v-for="(item, idx) in items" :key="`m2-${idx}`">
          <span class="whitespace-nowrap text-xs font-bold tracking-normal sm:text-sm">{{ item }}</span>
          <span class="text-xs text-brand-400">◆</span>
        </template>
      </div>
    </div>
  </section>
</template>
