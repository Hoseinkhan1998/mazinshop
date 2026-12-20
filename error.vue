<script setup lang="ts">
import { computed } from "vue";
import type { NuxtError } from "#app";
import { formatNumber } from "~/utils/format";

const props = defineProps<{
  error: NuxtError;
}>();

const statusCode = computed(() => Number(props.error?.statusCode) || 500);
const isNotFound = computed(() => statusCode.value === 404);

useHead(() => ({
  title: isNotFound.value ? "صفحه یافت نشد | مزین شاپ" : "خطای غیرمنتظره | مزین شاپ",
  htmlAttrs: {
    lang: "fa",
    dir: "rtl",
  },
}));

const goHome = () => clearError({ redirect: "/" });
const goProducts = () => clearError({ redirect: "/products" });
const goContact = () => clearError({ redirect: "/contactus" });
</script>

<template>
  <div dir="rtl" lang="fa" class="flex min-h-[100dvh] items-center justify-center bg-brand-50 px-4 py-10 text-stone-800">
    <main class="w-full max-w-lg rounded-panel border-[1px] border-brand-200 bg-[#fff] p-6 text-center shadow-overlay sm:p-10">
      <div class="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-full bg-brand-100 text-primary">
        <v-icon :icon="isNotFound ? 'mdi-compass-off-outline' : 'mdi-alert-circle-outline'" size="40" aria-hidden="true" />
      </div>

      <p class="mb-2 text-4xl font-black text-primary sm:text-5xl" aria-hidden="true">
        {{ formatNumber(statusCode) }}
      </p>

      <h1 class="page-title font-black leading-heading text-stone-900">
        {{ isNotFound ? "صفحه مورد نظر یافت نشد" : "مشکلی پیش آمده است" }}
      </h1>

      <p class="mx-auto mt-3 max-w-sm text-sm leading-body text-stone-600">
        {{
          isNotFound
            ? "ممکن است نشانی واردشده نادرست باشد یا این صفحه جابه‌جا شده باشد."
            : "در حال حاضر امکان نمایش این صفحه وجود ندارد. لطفاً کمی بعد دوباره تلاش کنید."
        }}
      </p>

      <div class="mt-7 flex flex-col gap-3 sm:flex-row sm:justify-center">
        <v-btn color="primary" variant="flat" height="48" class="px-6 font-bold" @click="goHome">
          بازگشت به صفحه اصلی
        </v-btn>
        <v-btn color="primary" variant="outlined" height="48" class="px-6 font-bold" @click="goProducts">
          مشاهده محصولات
        </v-btn>
      </div>

      <div class="mt-5">
        <button
          type="button"
          class="inline-flex min-h-11 items-center gap-1.5 rounded-control px-3 text-xs font-bold text-stone-600 cursor-pointer hover:bg-brand-50 hover:text-primary focus-visible:outline-2 focus-visible:outline-primary"
          @click="goContact">
          <v-icon icon="mdi-message-text-outline" size="18" aria-hidden="true" />
          نیاز به راهنمایی دارید؟ تماس با ما
        </button>
      </div>
    </main>
  </div>
</template>
