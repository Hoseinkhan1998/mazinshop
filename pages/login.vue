<script setup lang="ts">
import { ref, computed } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useToast } from "~/composables/useToast";
import { useDevLogin, type DevRole } from "~/composables/useDevLogin";
import { sanitizeRedirectPath } from "~/utils/address";
import { business } from "~/config/business";

useHead({
  title: "ورود به حساب کاربری | مزین شاپ",
});
useSeoMeta({
  robots: "noindex, nofollow",
});

const { trigger: showToast } = useToast();
const route = useRoute();
const router = useRouter();
const { enabled: devLoginEnabled, loginAs } = useDevLogin();

// Same-origin relative paths only ("//evil.com" and "/\evil.com" are rejected)
const redirectTo = computed(() => sanitizeRedirectPath(route.query.redirect as string | undefined, "/"));

const loadingRole = ref<DevRole | null>(null);
const errorMessage = ref("");

const devLogin = async (role: DevRole) => {
  if (loadingRole.value) return;
  errorMessage.value = "";
  loadingRole.value = role;
  try {
    await loginAs(role);
    showToast("با موفقیت وارد شدید!", "success");
    await router.push(redirectTo.value);
  } catch (e: any) {
    errorMessage.value = e?.data?.statusMessage || e?.message || "ورود با خطا مواجه شد.";
  } finally {
    loadingRole.value = null;
  }
};
</script>

<template>
  <ClientOnly>
    <div class="grid min-h-[100dvh] grid-cols-1 bg-brand-50/50 lg:grid-cols-2">
      <!-- Form column -->
      <div class="relative flex min-w-0 flex-col px-4 py-5 sm:px-6 lg:px-10 lg:py-8">
        <!-- Subtle mobile background -->
        <img
          src="/images/login1.png"
          alt=""
          aria-hidden="true"
          class="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-[0.14] lg:hidden" />

        <!-- In-flow back link (never collides with card on 360px or short viewports) -->
        <div class="relative z-10 mb-6 flex justify-start">
          <NuxtLink
            to="/"
            class="inline-flex min-h-11 items-center gap-2 rounded-control border-[1px] border-brand-200 bg-[#fff]/90 px-4 text-xs font-bold text-stone-700 shadow-resting transition-colors hover:border-primary hover:bg-brand-50 hover:text-primary focus-visible:outline-2 focus-visible:outline-primary sm:text-sm motion-reduce:transition-none">
            <v-icon icon="mdi-arrow-right" size="18" aria-hidden="true" />
            <span>بازگشت به خانه</span>
          </NuxtLink>
        </div>

        <!-- Centered card -->
        <div class="relative z-10 flex flex-1 items-center justify-center py-4">
          <div class="w-full max-w-md rounded-panel border-[1px] border-brand-200 bg-[#fff]/90 p-6 shadow-overlay backdrop-blur-sm sm:p-8">
            <div class="mb-6 text-center">
              <h1 class="text-2xl font-black leading-heading text-stone-900 sm:text-3xl">
                به <span class="text-primary">مزین شاپ</span> خوش آمدید
              </h1>
            </div>

            <!-- Dev-only login switch (never active in production) -->
            <div v-if="devLoginEnabled">
              <div class="mb-5 flex justify-center">
                <span class="rounded-full border border-amber-300 bg-amber-100 px-3 py-1 text-xs font-bold text-amber-900">
                  فقط محیط توسعه
                </span>
              </div>

              <p v-if="errorMessage" role="alert" class="mb-4 rounded-control bg-error/10 px-3 py-2 text-center text-xs font-bold text-error">
                {{ errorMessage }}
              </p>

              <div class="flex flex-col gap-3">
                <v-btn
                  color="primary"
                  variant="flat"
                  height="48"
                  block
                  class="font-bold"
                  :loading="loadingRole === 'admin'"
                  :disabled="Boolean(loadingRole)"
                  @click="devLogin('admin')">
                  <v-icon start size="20" aria-hidden="true">mdi-crown</v-icon>
                  ورود به‌عنوان ادمین (تست)
                </v-btn>

                <v-btn
                  color="primary"
                  variant="outlined"
                  height="48"
                  block
                  class="font-bold"
                  :loading="loadingRole === 'user'"
                  :disabled="Boolean(loadingRole)"
                  @click="devLogin('user')">
                  <v-icon start size="20" aria-hidden="true">mdi-account</v-icon>
                  ورود به‌عنوان کاربر عادی (تست)
                </v-btn>
              </div>
            </div>

            <!-- Production state -->
            <div v-else class="text-center">
              <div class="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-brand-100 text-primary">
                <v-icon icon="mdi-account-clock-outline" size="32" aria-hidden="true" />
              </div>
              <p class="mb-2 text-base font-bold leading-body text-stone-800">
                ورود به حساب کاربری به‌زودی فعال می‌شود
              </p>
              <p class="mb-6 text-xs leading-body text-stone-600 sm:text-sm">
                برای سفارش نیازی به حساب ندارید؛ با
                <a
                  :href="`tel:${business.mobile}`"
                  dir="ltr"
                  class="inline-flex min-h-11 items-center font-bold text-primary underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-primary">
                  {{ business.mobile }}
                </a>
                تماس بگیرید.
              </p>
              <v-btn to="/" color="primary" variant="flat" height="48" block class="font-bold">
                بازگشت به صفحه اصلی
              </v-btn>
            </div>
          </div>
        </div>
      </div>

      <!-- Decorative side image -->
      <div class="relative hidden min-h-[100dvh] overflow-hidden bg-brand-900 lg:block">
        <img src="/images/login2.png" alt="" aria-hidden="true" class="h-full w-full object-cover object-center" />
        <div aria-hidden="true" class="absolute inset-0 bg-gradient-to-r from-[#fff]/15 to-transparent"></div>
      </div>
    </div>
  </ClientOnly>
</template>
