<script setup lang="ts">
// Shown wherever an online order cannot be completed yet.
import { business } from "~/config/business";
</script>

<template>
  <div class="rounded-card border-[1px] border-brand-200 bg-white p-4 text-center" data-testid="order-notice">
    <p class="text-sm font-bold text-stone-800 leading-7">ثبت سفارش و پرداخت اینترنتی هنوز فعال نیست.</p>
    <p class="text-xs text-stone-600 leading-6 mt-1">برای سفارش تماس بگیرید؛ {{ business.workingHours }}.</p>
    <a :href="`tel:${business.mobile}`" class="mybg hov mt-3 min-h-12 w-full rounded-2xl flex items-center justify-center gap-2 font-bold">
      <v-icon icon="mdi-phone-outline" size="20" />
      <span dir="ltr">{{ business.mobile }}</span>
    </a>
    <NuxtLink to="/contactus" class="mt-1 min-h-11 flex items-center justify-center text-xs font-bold text-primary underline underline-offset-4">راه‌های دیگر تماس</NuxtLink>
  </div>
</template>
