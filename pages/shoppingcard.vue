<script setup lang="ts">
import { computed, ref, onMounted } from "vue";
import { useRouter } from "vue-router";
import { useCartStore } from "~/stores/cart";
import { useAuthStore } from "~/stores/auth";
import { useToast } from "~/composables/useToast";
import { useDevLogin } from "~/composables/useDevLogin";
import { useGlobalLoading } from "~/composables/useGlobalLoading";
import { business } from "~/config/business";
import { formatNumber } from "~/utils/format";

useHead({
  title: "سبد خرید | مزین شاپ",
});
useSeoMeta({
  robots: "noindex, nofollow",
});

const FALLBACK_IMAGE = "/images/type-default.jpg";

const cartStore = useCartStore();
const authStore = useAuthStore();
const router = useRouter();
const { trigger: showToast } = useToast();
const { enabled: devLoginEnabled } = useDevLogin();
const { setGlobalLoading } = useGlobalLoading();

// Without a login there is no way to finish an order online
const canCheckout = computed(() => devLoginEnabled.value || authStore.isLoggedIn);

const firstLoadDone = ref(false);
const showLoginPrompt = ref(false);
const proceeding = ref(false);
const busyVariantId = ref<number | null>(null);
const failedImages = ref<Set<string>>(new Set());

setGlobalLoading(true);

onMounted(async () => {
  try {
    await cartStore.initializeCart();
  } finally {
    firstLoadDone.value = true;
    setGlobalLoading(false);
  }
});

const getItemImage = (url: string | null | undefined) => {
  const trimmed = typeof url === "string" ? url.trim() : "";
  if (!trimmed || failedImages.value.has(trimmed)) return FALLBACK_IMAGE;
  return trimmed;
};

const markImageFailed = (url: string | null | undefined) => {
  const trimmed = typeof url === "string" ? url.trim() : "";
  if (!trimmed || trimmed === FALLBACK_IMAGE || failedImages.value.has(trimmed)) return;
  const next = new Set(failedImages.value);
  next.add(trimmed);
  failedImages.value = next;
};

const handleProceedToCheckout = async () => {
  if (proceeding.value || cartStore.totalItems === 0) return;
  proceeding.value = true;
  try {
    await cartStore.revalidate({ force: true });
    if (cartStore.totalItems === 0) return;
    if (authStore.isLoggedIn) {
      await router.push("/userInfo");
    } else {
      showLoginPrompt.value = true;
    }
  } finally {
    proceeding.value = false;
  }
};

const goToLogin = () => {
  showLoginPrompt.value = false;
  router.push({ path: "/login", query: { redirect: "/userInfo" } });
};

const handleUpdateQuantity = async (variantId: number, newQuantity: number) => {
  if (busyVariantId.value !== null) return;
  busyVariantId.value = variantId;
  try {
    await cartStore.updateQuantity(variantId, newQuantity);
  } catch (error: any) {
    showToast(error?.message || "خطا در تغییر تعداد محصول.", "error");
  } finally {
    busyVariantId.value = null;
  }
};

const handleRemoveItem = async (variantId: number) => {
  if (busyVariantId.value !== null) return;
  busyVariantId.value = variantId;
  try {
    await cartStore.removeItem(variantId);
    showToast("محصول از سبد خرید حذف شد.", "info");
  } catch (error: any) {
    showToast(error?.message || "خطا در حذف محصول از سبد خرید.", "error");
  } finally {
    busyVariantId.value = null;
  }
};
</script>

<template>
  <div>
    <div class="page-container py-6 pb-8 lg:py-8">
      <!-- Loading state -->
      <div v-if="!firstLoadDone" class="flex min-h-[45vh] items-center justify-center" aria-busy="true" aria-label="در حال بارگذاری سبد خرید">
        <AppLoader />
      </div>

      <!-- Empty state -->
      <div v-else-if="!cartStore.items || cartStore.items.length === 0">
        <h1 class="page-title mb-4 font-black text-stone-900">سبد خرید</h1>
        <div class="rounded-panel border-[1px] border-dashed border-brand-300 bg-brand-50/60">
          <UiEmptyState
            icon="mdi-cart-off"
            title="سبد خرید شما خالی است"
            description="برای مشاهده محصولات و افزودن کالا به سبد خرید، به فروشگاه سر بزنید."
            action-label="مشاهده محصولات"
            action-to="/products" />
        </div>
      </div>

      <!-- Populated cart -->
      <div v-else>
        <CheckoutStepper :current-step="1" />

        <div class="mb-6 flex flex-wrap items-center gap-3">
          <h1 class="page-title font-black text-stone-900">سبد خرید</h1>
          <span class="rounded-full bg-brand-100 px-3 py-1 text-xs font-bold text-brand-800">
            {{ formatNumber(cartStore.totalItems) }} کالا
          </span>
        </div>

        <div class="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start lg:gap-8">
          <!-- Cart items list -->
          <div class="flex min-w-0 flex-col gap-4 lg:col-span-8">
            <article
              v-for="item in cartStore.items"
              :key="item.variantId"
              class="flex flex-col gap-4 rounded-card border-[1px] border-brand-200 bg-[#fff] p-4 shadow-resting sm:flex-row sm:items-center">
              <div class="flex items-start gap-3 sm:contents">
                <!-- Square thumbnail -->
                <NuxtLink
                  :to="`/products/${item.productId}`"
                  class="block h-20 w-20 shrink-0 overflow-hidden rounded-input border-[1px] border-brand-200 bg-stone-100 focus-visible:outline-2 focus-visible:outline-primary sm:h-28 sm:w-28">
                  <img
                    :src="getItemImage(item.image)"
                    :alt="item.name"
                    class="h-full w-full object-cover"
                    @error="markImageFailed(item.image)" />
                </NuxtLink>

                <!-- Title & delete (mobile row) -->
                <div class="min-w-0 flex-1 sm:hidden">
                  <div class="flex items-start justify-between gap-2">
                    <NuxtLink
                      :to="`/products/${item.productId}`"
                      class="line-clamp-2 min-w-0 flex-1 text-sm font-bold leading-6 text-stone-900 hover:text-primary focus-visible:outline-2 focus-visible:outline-primary">
                      {{ item.name }}
                    </NuxtLink>
                    <button
                      type="button"
                      :disabled="busyVariantId === item.variantId"
                      :aria-label="`حذف ${item.name} از سبد خرید`"
                      class="flex h-11 w-11 shrink-0 items-center justify-center rounded-control text-error cursor-pointer hover:bg-error/10 focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-default disabled:opacity-50"
                      @click="handleRemoveItem(item.variantId)">
                      <v-icon icon="mdi-trash-can-outline" size="20" aria-hidden="true" />
                    </button>
                  </div>
                  <p v-if="item.variantName" class="mt-1 text-xs text-stone-600">{{ item.variantName }}</p>
                </div>
              </div>

              <!-- Info, stepper, price -->
              <div class="flex min-w-0 flex-1 flex-col gap-3">
                <div class="hidden sm:flex sm:items-start sm:justify-between sm:gap-3">
                  <div class="min-w-0">
                    <NuxtLink
                      :to="`/products/${item.productId}`"
                      class="line-clamp-2 text-base font-bold leading-6 text-stone-900 hover:text-primary focus-visible:outline-2 focus-visible:outline-primary">
                      {{ item.name }}
                    </NuxtLink>
                    <p v-if="item.variantName" class="mt-1 flex items-center gap-1.5 text-xs text-stone-600">
                      <v-icon icon="mdi-layers-outline" size="16" class="text-stone-400" aria-hidden="true" />
                      {{ item.variantName }}
                    </p>
                  </div>

                  <button
                    type="button"
                    :disabled="busyVariantId === item.variantId"
                    :aria-label="`حذف ${item.name} از سبد خرید`"
                    class="flex h-11 w-11 shrink-0 items-center justify-center rounded-control text-error cursor-pointer hover:bg-error/10 focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-default disabled:opacity-50"
                    @click="handleRemoveItem(item.variantId)">
                    <v-icon icon="mdi-trash-can-outline" size="20" aria-hidden="true" />
                  </button>
                </div>

                <!-- Stock hint -->
                <p v-if="item.quantity >= item.stock" class="text-xs font-bold text-warning">
                  حداکثر موجودی انبار ({{ formatNumber(item.stock) }} عدد) انتخاب شده است.
                </p>
                <p v-else-if="item.stock > 0 && item.stock < 6" class="text-xs font-bold text-warning">
                  تنها {{ formatNumber(item.stock) }} عدد در انبار باقی مانده
                </p>

                <!-- Stepper + Price -->
                <div class="flex flex-wrap items-center justify-between gap-3">
                  <UiQuantityStepper
                    :model-value="item.quantity"
                    :min="1"
                    :max="item.stock"
                    :disabled="busyVariantId === item.variantId"
                    :label="`تعداد ${item.name}`"
                    @update:model-value="(val) => handleUpdateQuantity(item.variantId, val)" />

                  <div class="flex flex-col items-end gap-0.5">
                    <UiPriceTag
                      :price="item.unitPrice"
                      :original-price="item.unitPrice < item.price ? item.price : null"
                      :percent="item.unitPrice < item.price ? item.discountPercent : 0"
                      size="md" />
                    <p v-if="item.quantity > 1" class="text-xs text-stone-600">
                      جمع: {{ formatNumber(item.unitPrice * item.quantity) }} تومان
                    </p>
                  </div>
                </div>
              </div>
            </article>
          </div>

          <!-- Order Summary -->
          <aside class="min-w-0 lg:col-span-4 lg:sticky lg:top-[calc(var(--header-height)+1rem)]">
            <div class="rounded-panel border-[1px] border-brand-200 bg-brand-50 p-5 shadow-resting sm:p-6">
              <h2 class="section-title mb-5 border-b border-dashed border-brand-200 pb-4 text-stone-900">خلاصه سفارش</h2>

              <div class="flex flex-col gap-3.5 text-sm">
                <div class="flex items-center justify-between gap-2 text-stone-600">
                  <span>قیمت کالاها ({{ formatNumber(cartStore.totalItems) }})</span>
                  <span class="font-bold text-stone-800 whitespace-nowrap">{{ formatNumber(cartStore.totalPrice + cartStore.totalSavings) }} تومان</span>
                </div>

                <div v-if="cartStore.totalSavings > 0" class="flex items-center justify-between gap-2 text-error">
                  <span>سود شما از تخفیف</span>
                  <span class="font-bold whitespace-nowrap">{{ formatNumber(cartStore.totalSavings) }} تومان</span>
                </div>

                <div class="flex items-start justify-between gap-3 text-stone-600">
                  <span class="shrink-0">هزینه ارسال</span>
                  <span class="text-end text-xs font-bold leading-5 text-stone-700">
                    {{ business.shipping.cost || "پیش از نهایی شدن سفارش اعلام می‌شود" }}
                  </span>
                </div>

                <div class="mt-2 flex items-center justify-between gap-2 border-t border-brand-200 pt-4">
                  <span class="text-base font-bold text-stone-900">جمع کل سبد خرید</span>
                  <UiPriceTag :price="cartStore.totalPrice" :show-percent="false" size="lg" />
                </div>
              </div>

              <!-- Desktop primary checkout button (below lg, the sticky bar owns the single CTA) -->
              <div v-if="canCheckout" class="mt-6 hidden lg:block">
                <v-btn
                  color="primary"
                  variant="flat"
                  height="48"
                  block
                  class="font-bold"
                  :loading="proceeding"
                  :disabled="cartStore.totalItems === 0 || proceeding"
                  @click="handleProceedToCheckout">
                  ادامه فرآیند خرید
                  <v-icon end size="20" aria-hidden="true">mdi-chevron-left</v-icon>
                </v-btn>
              </div>
              <InfoOrderNotice v-else class="mt-5" />

              <InfoTermsNotice v-if="canCheckout" class="mt-4" />

              <NuxtLink
                to="/returns"
                class="mt-3 flex min-h-11 items-center justify-center gap-2 rounded-input text-xs font-bold text-stone-600 hover:bg-brand-100 hover:text-primary focus-visible:outline-2 focus-visible:outline-primary">
                <v-icon icon="mdi-history" size="18" aria-hidden="true" />
                ۷ روز کاری مهلت انصراف؛ رویه بازگشت کالا
              </NuxtLink>
            </div>
          </aside>
        </div>
      </div>
    </div>

    <!-- Single Mobile/Tablet Sticky Checkout Bar (stops cleanly above footer, zero overlap) -->
    <div
      v-if="firstLoadDone && cartStore.items && cartStore.items.length > 0"
      data-testid="mobile-checkout-bar"
      class="mobile-checkout-bar sticky bottom-0 z-(--z-bottom-bar) border-t border-brand-200 bg-[#fff]/95 px-4 pt-3 shadow-overlay backdrop-blur-sm lg:hidden">
      <div class="flex items-center justify-between gap-4">
        <div class="min-w-0">
          <p class="text-xs font-bold text-stone-600">جمع کل</p>
          <UiPriceTag :price="cartStore.totalPrice" :show-percent="false" size="sm" />
        </div>

        <v-btn
          v-if="canCheckout"
          color="primary"
          variant="flat"
          height="44"
          class="min-w-36 shrink-0 font-bold"
          :loading="proceeding"
          :disabled="cartStore.totalItems === 0 || proceeding"
          @click="handleProceedToCheckout">
          ادامه فرآیند خرید
        </v-btn>

        <a
          v-else
          :href="`tel:${business.mobile}`"
          class="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-control bg-primary px-5 text-sm font-bold text-[#fff] shadow-resting hover:bg-brand-700 focus-visible:outline-2 focus-visible:outline-primary">
          <v-icon icon="mdi-phone-outline" size="18" aria-hidden="true" />
          تماس برای سفارش
        </a>
      </div>
    </div>

    <!-- Guest Login Notice Dialog -->
    <UiResponsiveDialog v-model="showLoginPrompt" title="نیاز به ورود به حساب" :max-width="440">
      <template #icon>
        <v-icon icon="mdi-account-lock-outline" color="primary" aria-hidden="true" />
      </template>
      <p class="text-stone-700">برای ثبت سفارش و ادامه تسویه‌حساب، لطفاً ابتدا وارد حساب کاربری خود شوید.</p>
      <template #actions>
        <v-btn variant="text" height="44" @click="showLoginPrompt = false">انصراف</v-btn>
        <v-btn color="primary" variant="flat" height="44" @click="goToLogin">ورود یا ثبت‌نام</v-btn>
      </template>
    </UiResponsiveDialog>
  </div>
</template>

<style scoped>
.mobile-checkout-bar {
  padding-bottom: max(0.75rem, env(safe-area-inset-bottom));
}
</style>
