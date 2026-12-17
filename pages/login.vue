<script setup lang="ts">
import { ref, computed } from "vue";
import { useToast } from "~/composables/useToast";
import { useDevLogin, type DevRole } from "~/composables/useDevLogin";
import { useRoute, useRouter } from "vue-router";
import { business } from "~/config/business";

const { trigger: showToast } = useToast();
const route = useRoute();
const router = useRouter();
const { enabled: devLoginEnabled, loginAs } = useDevLogin();

// same-origin paths only ("//evil.com" and "/\evil.com" are rejected)
const redirectTo = computed(() => {
  const q = (route.query.redirect as string) || "/";
  return q.startsWith("/") && !q.startsWith("//") && !q.startsWith("/\\") ? q : "/";
});

const loadingRole = ref<DevRole | null>(null);
const errorMessage = ref("");

const devLogin = async (role: DevRole) => {
  errorMessage.value = "";
  loadingRole.value = role;
  try {
    await loginAs(role);
    showToast("با موفقیت وارد شدید!", "success");
    router.push(redirectTo.value);
  } catch (e: any) {
    errorMessage.value = e?.data?.statusMessage || e?.message || "ورود با خطا مواجه شد.";
  } finally {
    loadingRole.value = null;
  }
};
</script>

<template>
  <ClientOnly>
    <div class="grid grid-cols-1 lg:grid-cols-2 overflow-hidden h-screen">
      <div class="flex relative justify-center items-center h-full bg-white">
        <div class="absolute top-5 right-5 z-20">
          <router-link
            to="/"
            class="cursor-pointer flex min-h-11 items-center justify-center !rounded-2xl px-5 py-2 gap-2 mybg border border-stone-200 transition-all duration-300 text-stone-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
            <v-icon size="18">mdi-arrow-right</v-icon>
            <p class="text-xs font-bold">بازگشت به خانه</p>
          </router-link>
        </div>

        <div class="flex flex-col justify-center items-center w-full h-full px-4 lg:bg-none bg-center bg-no-repeat relative">
          <img src="/images/login1.png" class="lg:hidden absolute inset-0 w-full h-full object-cover opacity-20" alt="" />

          <div class="login-glass-card !p-10 !rounded-3xl w-full max-w-[450px] z-10">
            <div class="text-center mb-8">
              <!-- <p class="text-stone-500 text-sm font-medium mb-1">خوش آمدید!</p> -->
              <h2 class="text-xl font-bold text-stone-800">به<span class="mazin-logo-text text-3xl mx-1">مزین شاپ</span> خوش آمدید</h2>
            </div>

            <div v-if="devLoginEnabled">
              <div class="flex justify-center mb-5">
                <span class="text-[11px] font-bold px-3 py-1 rounded-full bg-amber-100 text-amber-800 border border-amber-300">فقط محیط توسعه</span>
              </div>

              <p v-if="errorMessage" class="text-red-500 mb-4 text-xs text-center font-bold">{{ errorMessage }}</p>

              <div class="flex flex-col gap-3">
                <v-btn class="!rounded-xl" :loading="loadingRole === 'admin'" :disabled="!!loadingRole" color="primarymain" block height="48" @click="devLogin('admin')">
                  <v-icon class="me-2 text-yellow-400" size="20">mdi-crown</v-icon>
                  <span class="font-bold">ورود به‌عنوان ادمین (تست)</span>
                </v-btn>
                <v-btn class="!rounded-xl" variant="outlined" color="#6d5842" :loading="loadingRole === 'user'" :disabled="!!loadingRole" block height="48" @click="devLogin('user')">
                  <v-icon class="me-2" size="20">mdi-account</v-icon>
                  <span class="font-bold">ورود به‌عنوان کاربر عادی (تست)</span>
                </v-btn>
              </div>
            </div>

            <div v-else class="text-center">
              <div class="w-16 h-16 bg-stone-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <v-icon size="32" color="primary">mdi-account-clock-outline</v-icon>
              </div>
              <p class="text-stone-600 font-medium mb-2 leading-8">ورود به حساب کاربری به‌زودی فعال می‌شود</p>
              <p class="text-xs text-stone-500 mb-6 leading-6">
                برای سفارش نیازی به حساب ندارید؛ با
                <a :href="`tel:${business.mobile}`" class="font-bold text-primary" dir="ltr">{{ business.mobile }}</a>
                تماس بگیرید.
              </p>
              <v-btn to="/" color="primarymain" block height="48" class="!rounded-xl">بازگشت به صفحه اصلی</v-btn>
            </div>

          </div>
        </div>
      </div>

      <div class="hidden lg:block h-screen relative overflow-hidden">
        <img src="/public/images/login2.png" class="h-full w-full object-cover object-center scale-105" alt="MazinShop Login" />
        <div class="absolute inset-0 bg-gradient-to-r from-white/20 to-transparent"></div>
      </div>
    </div>
  </ClientOnly>
</template>

<style scoped>
/* انیمیشن برای حرکت رنگ‌ها در متن */
@keyframes rgb-flow {
  0% {
    background-position: 0% 50%;
  }
  50% {
    background-position: 100% 50%;
  }
  100% {
    background-position: 0% 50%;
  }
}

.mazin-logo-text {
  /* گرادینت رنگی هماهنگ با تم سایت شما (طلایی، قهوه‌ای روشن، نارنجی ملایم) */
  background: linear-gradient(90deg, #6d5842, #b3a08a, #d4af37, #6d5842);
  background-size: 300% 300%;
  -webkit-background-clip: text;
  background-clip: text;
  -webkit-text-fill-color: transparent;
  display: inline-block;
  font-weight: 900;
  animation: rgb-flow 4s ease infinite;
}

.login-glass-card {
  background: rgba(255, 255, 255, 0.75) !important;
  backdrop-filter: blur(12px) !important;
  border: 1px solid rgba(109, 88, 66, 0.2) !important;
  box-shadow: 0 10px 40px -10px rgba(0, 0, 0, 0.1) !important;
}
</style>
