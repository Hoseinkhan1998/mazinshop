<script setup lang="ts">
import { useCartStore } from "~/stores/cart";
import { business } from "~/config/business";
import { useToast } from "~/composables/useToast";
import { useAuthStore } from "~/stores/auth";
import { computed, ref, onMounted } from "vue";
import { useRouter } from "vue-router";
import { useDevLogin } from "~/composables/useDevLogin";
import { useGlobalLoading } from "~/composables/useGlobalLoading";

const cartStore = useCartStore();
const authStore = useAuthStore();
const router = useRouter();
const { trigger: showToast } = useToast();
const showLoginPrompt = ref(false);
const { enabled: devLoginEnabled } = useDevLogin();
// without a login there is no way to finish an order online: say so instead of starting the checkout
const canCheckout = computed(() => devLoginEnabled.value || authStore.isLoggedIn);

const { setGlobalLoading } = useGlobalLoading();
const firstLoadDone = ref(false);
setGlobalLoading(true);

// در زمان بارگذاری این صفحه (اگر کاربر مستقیماً وارد شود)
// سبد خرید را بارگذاری می‌کنیم
onMounted(async () => {
  await cartStore.initializeCart();
  firstLoadDone.value = true;
  setGlobalLoading(false);
});

const formatNumber = (num: number) => {
  return num.toLocaleString("fa-IR");
};

const handleProceedToCheckout = async () => {
  await cartStore.revalidate({ force: true }); // قیمت و موجودی زنده را دوباره بررسی کن
  if (cartStore.totalItems === 0) return;
  if (authStore.isLoggedIn) {
    router.push("/userInfo");
  } else {
    showLoginPrompt.value = true;
  }
};

const goToLogin = () => {
  router.push({ path: "/login", query: { redirect: "/userInfo" } });
};

const handleUpdateQuantity = async (variantId: number, newQuantity: number) => {
  try {
    await cartStore.updateQuantity(variantId, newQuantity);
  } catch (error: any) {
    showToast(error.message, "error");
  }
};

const handleRemoveItem = (variantId: number) => {
  cartStore.removeItem(variantId);
  showToast("محصول از سبد خرید حذف شد.", "info");
};
</script>

<template>
  <div v-if="!firstLoadDone" class="w-full min-h-screen !mt-[-16vh] flex items-center justify-center">
    <AppLoader />
  </div>
  <div
    v-else-if="!cartStore.items || cartStore.items.length === 0"
    class="flex flex-col items-center justify-center min-h-[50vh] bg-white rounded-3xl border border-dashed border-stone-200 shadow-sm">
    <v-icon size="100" color="stone-lighten-3" class="mb-6 opacity-20">mdi-cart-off</v-icon>
    <p class="text-xl font-bold text-stone-400 mb-6">سبد خرید شما فعلاً خالی است!</p>
    <v-btn to="/products" color="primary" height="48" class="!rounded-xl !px-10 mybg hov"> شروع خرید از MazinShop </v-btn>
  </div>
  <div v-else class="mx-auto px-4 lg:pb-0">
    <div class="flex items-center gap-4 mb-8">
      <h1 class="text-3xl font-black text-stone-800">سبد خرید</h1>
      <v-chip v-if="cartStore.totalItems > 0" color="primary" size="small" variant="flat"> {{ formatNumber(cartStore.totalItems) }} کالا </v-chip>
    </div>

    <div class="grid grid-cols-12 gap-y-6 lg:gap-8 items-start">
      <!-- سبد خرید -->
      <div class="col-span-12 lg:col-span-8 min-w-0 !space-y-4">
        <div
          v-for="item in cartStore.items"
          :key="item.variantId"
          class="group bg-white rounded-xl border border-stone-100 transition-all duration-300 hover:shadow-xl hover:shadow-stone-100 flex gap-3 sm:gap-6 items-center p-3">
          <div class="w-20 h-20 sm:w-32 sm:h-32 flex-shrink-0 bg-stone-50 rounded-xl overflow-hidden border border-stone-50">
            <img :src="item.image" :alt="item.name" class="w-full h-full object-contain mix-blend-multiply" />
          </div>

          <div class="flex-1 min-w-0">
            <div class="flex items-start justify-between gap-2">
              <h2 class="text-base sm:text-lg font-semibold flex-1 min-w-0 text-start text-stone-800 mb-2 truncate">{{ item.name }}</h2>
              <v-btn icon variant="tonal" color="red-lighten-4" size="40" class="!rounded-xl flex-shrink-0" @click="handleRemoveItem(item.variantId)">
                <v-icon size="20" color="red">mdi-trash-can-outline</v-icon>
                <v-tooltip activator="parent" location="top">حذف کالا</v-tooltip>
              </v-btn>
            </div>
            <div class="flex items-center ps-3 gap-2 mb-4">
              <v-icon size="16" color="stone-lighten-2">mdi-layers-outline</v-icon>
              <span class="text-xs text-stone-500 font-medium">{{ item.variantName }}</span>
            </div>

            <div class="flex flex-wrap items-center justify-between gap-3 sm:gap-4">
              <div class="flex items-center bg-stone-50 rounded-xl border border-stone-100">
                <v-btn icon variant="text" size="32" color="primary" @click="handleUpdateQuantity(item.variantId, item.quantity + 1)" :disabled="item.quantity >= item.stock">
                  <v-icon size="18">mdi-plus</v-icon>
                </v-btn>
                <span class="w-10 text-center font-black text-stone-700">{{ formatNumber(item.quantity) }}</span>
                <v-btn icon variant="text" size="32" @click="handleUpdateQuantity(item.variantId, item.quantity - 1)" :disabled="item.quantity <= 1">
                  <v-icon size="18">mdi-minus</v-icon>
                </v-btn>
              </div>

              <div class="flex items-center gap-6">
                <div class="flex flex-col items-end">
                  <div v-if="item.unitPrice < item.price" class="flex items-center gap-2 mb-1">
                    <span class="text-xs text-stone-400 line-through">{{ formatNumber(item.price) }}</span>
                    <span class="bg-red-500 text-white rounded-full px-2 text-[10px] font-bold">{{ formatNumber(item.discountPercent) }}٪ تخفیف</span>
                  </div>
                  <p class="text-lg font-black text-stone-800">{{ formatNumber(item.unitPrice) }} <span class="text-[10px] text-stone-500">تومان</span></p>
                  <p v-if="item.quantity > 1" class="text-[11px] text-stone-500">جمع: {{ formatNumber(item.unitPrice * item.quantity) }} تومان</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <!-- خلاصه سفارش -->
      <div class="col-span-12 lg:col-span-4 min-w-0 lg:sticky lg:top-[calc(var(--header-height)+1rem)]">
        <div class="bg-stone-50 rounded-3xl border border-stone-100 !p-6 shadow-sm">
          <h2 class="text-xl font-bold text-stone-800 mb-6 pb-4 border-b border-dashed border-stone-200">خلاصه سفارش</h2>

          <div class="!space-y-4 mb-8">
            <div class="flex justify-between items-center text-stone-500">
              <span class="text-sm">قیمت کالاها ({{ formatNumber(cartStore.totalItems) }})</span>
              <span class="font-bold">{{ formatNumber(cartStore.totalPrice + cartStore.totalSavings) }} تومان</span>
            </div>
            <div v-if="cartStore.totalSavings > 0" class="flex justify-between items-center text-red-500">
              <span class="text-sm">سود شما از تخفیف</span>
              <span class="font-bold">{{ formatNumber(cartStore.totalSavings) }} تومان</span>
            </div>
            <div class="flex justify-between items-center gap-3 text-stone-500">
              <span class="text-sm shrink-0">هزینه ارسال</span>
              <span class="text-xs font-bold text-stone-600 text-left">{{ business.shipping.cost || "پیش از نهایی شدن سفارش اعلام می‌شود" }}</span>
            </div>
            <div class="pt-4 border-t border-stone-200 flex justify-between items-center">
              <span class="text-base font-bold text-stone-800">جمع کل سبد خرید:</span>
              <div class="text-left">
                <p class="text-2xl font-black text-primary">{{ formatNumber(cartStore.totalPrice) }}</p>
                <p class="text-[10px] text-stone-500 font-bold">تومان</p>
              </div>
            </div>
          </div>
          <div v-if="canCheckout" class="flex justify-center items-center px-2">
            <button class="!rounded-2xl !text-base sm:!text-lg w-full py-3 flex items-center justify-center !font-semibold mybg hov" :disabled="cartStore.totalItems === 0" @click="handleProceedToCheckout">
              ادامه فرآیند خرید
              <v-icon end class="ms-2">mdi-chevron-left</v-icon>
            </button>
          </div>
          <InfoOrderNotice v-else />
          <InfoTermsNotice v-if="canCheckout" class="mt-4" />
          <NuxtLink to="/returns" class="mt-2 min-h-11 flex items-center gap-2 justify-center text-xs text-stone-500 hover:text-primary">
            <v-icon size="18">mdi-history</v-icon>
            ۷ روز کاری مهلت انصراف؛ رویه بازگشت کالا
          </NuxtLink>
        </div>
      </div>
    </div>

    <div class="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur border-t border-stone-200 px-4 py-3 flex items-center justify-between gap-4" data-testid="mobile-checkout-bar">
      <div>
        <p class="text-[10px] text-stone-500 font-bold">جمع کل</p>
        <p class="text-lg font-black text-primary leading-tight">{{ formatNumber(cartStore.totalPrice) }} <span class="text-[10px] text-stone-500">تومان</span></p>
      </div>
      <button v-if="canCheckout" class="!rounded-2xl px-6 min-h-[44px] flex items-center justify-center !font-semibold mybg hov" :disabled="cartStore.totalItems === 0" @click="handleProceedToCheckout">ادامه خرید</button>
      <a v-else :href="`tel:${business.mobile}`" class="!rounded-2xl px-6 min-h-[44px] flex items-center justify-center gap-2 !font-semibold mybg hov">
        <v-icon icon="mdi-phone-outline" size="18" />
        تماس برای سفارش
      </a>
    </div>

    <v-dialog v-model="showLoginPrompt" max-width="450">
      <v-card class="!rounded-3xl !p-6">
        <div class="text-center mb-6">
          <div class="w-16 h-16 bg-stone-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <v-icon size="32" color="primary">mdi-account-lock-outline</v-icon>
          </div>
          <h3 class="text-xl font-bold text-stone-800">نیاز به ورود به حساب</h3>
          <p class="text-sm text-stone-500 mt-2">برای ثبت سفارش و ادامه تسویه‌حساب، لطفاً ابتدا وارد شوید.</p>
        </div>
        <div class="flex flex-col gap-3">
          <v-btn color="primary" height="48" class="!rounded-xl mybg hov" @click="goToLogin"> ورود یا ثبت‌نام </v-btn>
          <v-btn variant="text" color="stone" @click="showLoginPrompt = false"> انصراف و بازگشت </v-btn>
        </div>
      </v-card>
    </v-dialog>
  </div>
</template>
