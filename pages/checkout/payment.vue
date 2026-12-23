<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { useRoute } from "vue-router";
import axios from "axios";
import { useCartStore } from "~/stores/cart";
import { useToast } from "~/composables/useToast";
import { useGlobalLoading } from "~/composables/useGlobalLoading";
import { business } from "~/config/business";
import { formatNumber } from "~/utils/format";
import { formatAddressLine, type AddressRecord } from "~/utils/address";

definePageMeta({
  middleware: "authenticated",
  ownContainer: true,
});

useHead({
  title: "پرداخت و نهایی‌سازی سفارش | مزین شاپ",
});
useSeoMeta({
  robots: "noindex, nofollow",
});

const route = useRoute();
const { $supabase, $config } = useNuxtApp();
const cartStore = useCartStore();
const { trigger: showToast } = useToast();
const { setGlobalLoading } = useGlobalLoading();

const firstLoadDone = ref(false);
const selectedAddress = ref<AddressRecord | null>(null);
const showDevNotice = ref(false);
const copying = ref(false);

const addressIdParam = computed(() => {
  const raw = Number(route.query.addressId);
  return Number.isSafeInteger(raw) && raw > 0 ? raw : null;
});

const readablePhone = computed(() => {
  const m = (business.mobile || "").trim();
  if (m.length === 11) {
    return `${m.slice(0, 4)} ${m.slice(4, 7)} ${m.slice(7)}`;
  }
  return m;
});

async function loadSelectedAddress() {
  if (!addressIdParam.value) return;
  try {
    const {
      data: { session },
    } = await $supabase.auth.getSession();
    const token = session?.access_token;
    if (!token) return;
    const url = `${$config.public.supabaseUrl}/rest/v1/addresses?id=eq.${addressIdParam.value}&select=*`;
    const { data } = await axios.get<AddressRecord[]>(url, {
      headers: {
        apikey: $config.public.supabaseKey,
        Authorization: `Bearer ${token}`,
      },
    });
    if (Array.isArray(data) && data.length > 0) {
      selectedAddress.value = data[0] ?? null;
    }
  } catch {
    // Gracefully optional preview
  }
}

setGlobalLoading(true);

onMounted(async () => {
  try {
    await cartStore.initializeCart();
    await loadSelectedAddress();
  } finally {
    firstLoadDone.value = true;
    setGlobalLoading(false);
  }
});

function handleConfirmPayment() {
  showDevNotice.value = true;
}

async function copyPhone() {
  if (copying.value || !business.mobile) return;
  copying.value = true;
  try {
    await navigator.clipboard.writeText(business.mobile);
    showToast("شماره تماس کپی شد.", "success");
  } catch {
    showToast("کپی شماره انجام نشد؛ لطفاً دستی یادداشت کنید.", "info");
  } finally {
    copying.value = false;
  }
}
</script>

<template>
  <div class="page-container py-6 pb-14 sm:py-8">
    <div v-if="firstLoadDone">
      <CheckoutStepper :current-step="3" />

      <h1 class="page-title mb-6 text-stone-900">پرداخت و نهایی‌سازی سفارش</h1>

      <UiEmptyState
        v-if="!cartStore.items || cartStore.items.length === 0"
        icon="mdi-cart-off"
        title="سبد خرید شما خالی است"
        description="برای مشاهده پیش‌نمایش پرداخت، ابتدا محصولی به سبد خرید اضافه کنید."
        action-label="مشاهده محصولات"
        action-to="/products" />

      <div v-else class="grid grid-cols-1 items-start gap-6 lg:grid-cols-12 lg:gap-8">
        <!-- Payment Method & Notice Panel -->
        <section class="min-w-0 lg:col-span-7" aria-label="روش پرداخت">
          <div class="rounded-panel border border-brand-200 bg-[#fff] p-5 shadow-resting sm:p-7">
            <Transition name="payment-fade" mode="out-in">
              <div v-if="!showDevNotice" key="method" class="flex flex-col gap-5">
                <div>
                  <h2 class="section-title text-stone-900">انتخاب روش پرداخت</h2>
                  <p class="mt-1 text-xs leading-body text-stone-600 sm:text-sm">
                    پیش از ثبت نهایی، جزئیات سفارش و نشانی ارسال را بررسی کنید.
                  </p>
                </div>

                <div
                  role="radio"
                  aria-checked="true"
                  class="flex items-start gap-3.5 rounded-[18px] border-2 border-primary bg-brand-50 p-4">
                  <span class="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary text-[#fff]">
                    <v-icon icon="mdi-credit-card-outline" size="22" aria-hidden="true" />
                  </span>
                  <div class="min-w-0 flex-1">
                    <div class="flex flex-wrap items-center justify-between gap-2">
                      <span class="text-sm font-black text-stone-900 sm:text-base">درگاه پرداخت آنلاین بانکی</span>
                      <span class="rounded-full bg-brand-200/80 px-2.5 py-0.5 text-xs font-bold text-brand-900">
                        در حال راه‌اندازی
                      </span>
                    </div>
                    <p class="mt-1 text-xs leading-body text-stone-600">
                      امکان پرداخت آنلاین به‌زودی فعال می‌شود؛ در حال حاضر می‌توانید هماهنگی سفارش را به‌صورت تلفنی انجام دهید.
                    </p>
                  </div>
                </div>

                <div class="pt-1">
                  <v-btn
                    color="primary"
                    variant="flat"
                    height="48"
                    block
                    class="font-bold"
                    @click="handleConfirmPayment">
                    پرداخت و ثبت نهایی سفارش
                    <v-icon end size="20" aria-hidden="true">mdi-chevron-left</v-icon>
                  </v-btn>
                </div>
              </div>

              <!-- Honest In-Development Notice State -->
              <div v-else key="notice" role="status" aria-live="polite" class="flex flex-col items-center py-4 text-center">
                <div class="flex h-16 w-16 items-center justify-center rounded-full bg-brand-100 text-primary">
                  <v-icon icon="mdi-phone-in-talk-outline" size="32" aria-hidden="true" />
                </div>

                <h2 class="mt-4 text-lg font-black leading-heading text-stone-900 sm:text-xl">
                  درگاه پرداخت و ثبت سفارش آنلاین در حال تکمیل است
                </h2>

                <p class="mt-2 max-w-md text-sm leading-body text-stone-600">
                  برای نهایی‌کردن این سفارش و هماهنگی ارسال، لطفاً با شماره تماس فروشگاه در ارتباط باشید.
                </p>

                <div class="mt-5 w-full max-w-sm rounded-[18px] border border-brand-200 bg-brand-50 p-4">
                  <p class="text-xs font-bold text-stone-500">شماره تماس مستقیم فروشگاه</p>
                  <p class="mt-1 text-xl font-black tracking-wide text-brand-900 tabular-nums" dir="ltr">
                    {{ readablePhone }}
                  </p>
                  <p v-if="business.workingHours" class="mt-1 text-xs text-stone-600">
                    ساعت پاسخ‌گویی: {{ business.workingHours }}
                  </p>
                </div>

                <div class="mt-6 flex w-full max-w-sm flex-col gap-3 sm:flex-row">
                  <a
                    :href="`tel:${business.mobile}`"
                    class="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-control bg-primary px-5 text-sm font-bold text-[#fff] shadow-resting transition-colors hover:bg-brand-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
                    <v-icon icon="mdi-phone-outline" size="18" aria-hidden="true" />
                    <span>تماس با فروشگاه</span>
                  </a>

                  <button
                    type="button"
                    class="inline-flex h-12 flex-1 cursor-pointer items-center justify-center gap-2 rounded-control border border-brand-300 bg-[#fff] px-5 text-sm font-bold text-brand-900 transition-colors hover:bg-brand-100 focus-visible:outline-2 focus-visible:outline-primary"
                    :disabled="copying"
                    @click="copyPhone">
                    <v-icon icon="mdi-content-copy" size="18" aria-hidden="true" />
                    <span>کپی شماره</span>
                  </button>
                </div>

                <div class="mt-6 flex flex-wrap items-center justify-center gap-4 border-t border-brand-200/70 pt-4 text-xs font-bold">
                  <NuxtLink to="/shoppingcard" class="inline-flex min-h-11 items-center text-primary underline underline-offset-4">
                    بازگشت به سبد خرید
                  </NuxtLink>
                  <NuxtLink to="/products" class="inline-flex min-h-11 items-center text-stone-700 underline underline-offset-4">
                    ادامه خرید در فروشگاه
                  </NuxtLink>
                </div>
              </div>
            </Transition>
          </div>
        </section>

        <!-- Order Summary Sidebar -->
        <aside class="min-w-0 lg:col-span-5 lg:sticky lg:top-[calc(var(--header-height)+1rem)]">
          <div class="rounded-panel border border-brand-200 bg-brand-50 p-5 shadow-resting sm:p-6">
            <h2 class="section-title mb-5 border-b border-dashed border-brand-200 pb-4 text-stone-900">خلاصه سفارش</h2>

            <ul class="flex flex-col gap-2.5 border-b border-brand-200/80 pb-4">
              <li v-for="item in cartStore.items" :key="item.variantId" class="flex items-start justify-between gap-3 text-xs">
                <div class="min-w-0">
                  <p class="line-clamp-1 font-bold text-stone-800">
                    {{ item.name }} × {{ formatNumber(item.quantity) }}
                  </p>
                  <p v-if="item.unitPrice < item.price" class="mt-0.5 flex items-center gap-1.5">
                    <span class="text-stone-500 line-through tabular-nums">{{ formatNumber(item.price) }}</span>
                    <span class="rounded-full bg-error px-2 text-xs font-bold leading-5 text-[#fff] tabular-nums">
                      ٪{{ formatNumber(item.discountPercent) }}
                    </span>
                  </p>
                </div>
                <span class="shrink-0 font-bold text-stone-800 whitespace-nowrap tabular-nums">
                  {{ formatNumber(item.unitPrice * item.quantity) }} تومان
                </span>
              </li>
            </ul>

            <div class="mt-4 flex flex-col gap-3 text-sm">
              <div class="flex items-center justify-between gap-2 text-stone-600">
                <span>قیمت کالاها ({{ formatNumber(cartStore.totalItems) }})</span>
                <span class="font-bold text-stone-800 whitespace-nowrap tabular-nums">
                  {{ formatNumber(cartStore.totalPrice + cartStore.totalSavings) }} تومان
                </span>
              </div>

              <div v-if="cartStore.totalSavings > 0" class="flex items-center justify-between gap-2 text-error">
                <span>سود شما از تخفیف</span>
                <span class="font-bold whitespace-nowrap tabular-nums">{{ formatNumber(cartStore.totalSavings) }} تومان</span>
              </div>

              <div class="flex items-start justify-between gap-3 text-stone-600">
                <span class="shrink-0">هزینه ارسال</span>
                <span class="text-end text-xs font-bold leading-5 text-stone-700">
                  {{ business.shipping.cost || "پیش از نهایی شدن سفارش اعلام می‌شود" }}
                </span>
              </div>
            </div>

            <div v-if="selectedAddress" class="mt-4 rounded-input border border-brand-200 bg-[#fff] p-3">
              <p class="text-xs font-bold text-stone-500">ارسال به:</p>
              <p class="mt-1 text-xs font-bold leading-5 text-stone-800 wrap-anywhere">
                {{ formatAddressLine(selectedAddress) }}
              </p>
            </div>

            <div class="mt-4 flex items-center justify-between gap-2 border-t border-brand-200 pt-4">
              <span class="text-base font-bold text-stone-900">مبلغ قابل پرداخت</span>
              <UiPriceTag :price="cartStore.totalPrice" :show-percent="false" size="lg" />
            </div>
          </div>
        </aside>
      </div>
    </div>
  </div>
</template>

<style scoped>
.payment-fade-enter-active,
.payment-fade-leave-active {
  transition: opacity 220ms ease, transform 220ms ease;
}
.payment-fade-enter-from {
  opacity: 0;
  transform: translate3d(0, 6px, 0);
}
.payment-fade-leave-to {
  opacity: 0;
  transform: translate3d(0, -4px, 0);
}
@media (prefers-reduced-motion: reduce) {
  .payment-fade-enter-active,
  .payment-fade-leave-active {
    transition: none;
  }
}
</style>
