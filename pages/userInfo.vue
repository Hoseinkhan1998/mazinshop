<script setup lang="ts">
import { ref, computed, onMounted, watch } from "vue";
import { useRouter } from "vue-router";
import axios from "axios";
import { useAuthStore } from "~/stores/auth";
import { useCartStore } from "~/stores/cart";
import { business } from "~/config/business";
import { useToast } from "~/composables/useToast";
import { useGlobalLoading } from "~/composables/useGlobalLoading";
import { formatNumber } from "~/utils/format";
import {
  formatAddressLine,
  isAddressSelfRecipient,
  type AddressRecord,
  type AddressFormValues,
  type AddressSubmitPayload,
} from "~/utils/address";

definePageMeta({
  middleware: "authenticated",
  ownContainer: true,
});

useHead({
  title: "اطلاعات ارسال و فاکتور | مزین شاپ",
});
useSeoMeta({
  robots: "noindex, nofollow",
});

const { $supabase, $config } = useNuxtApp();
const authStore = useAuthStore();
const cartStore = useCartStore();
const router = useRouter();
const { trigger: showToast } = useToast();
const { setGlobalLoading } = useGlobalLoading();

const firstLoadDone = ref(false);
const loadingAddresses = ref(true);
const addressLoadError = ref<string | null>(null);
const addresses = ref<AddressRecord[]>([]);
const mode = ref<"select" | "create">("select");
const selectedAddressId = ref<number | null>(null);
const editingAddressId = ref<number | null>(null);

const savingAddress = ref(false);
const deletingAddress = ref(false);
const settingDefaultId = ref<number | null>(null);

const confirmDeleteOpen = ref(false);
const addressIdToDelete = ref<number | null>(null);

const personal = ref({
  full_name: "",
  phone: "",
});

const emptyFormValues = (): AddressFormValues => ({
  title: "",
  province: "",
  city: "",
  street_address: "",
  plaque: "",
  unit: "",
  postal_code: "",
  email: "",
  recipient_name: "",
  phone: "",
  notSelfRecipient: false,
});

const formInitialValues = ref<AddressFormValues>(emptyFormValues());

setGlobalLoading(true);

const selectedAddress = computed(() => addresses.value.find((a) => a.id === selectedAddressId.value) || null);
const isBusy = computed(() => savingAddress.value || deletingAddress.value || settingDefaultId.value !== null);

const proceedToPayment = () => {
  if (!selectedAddressId.value || !cartStore.items?.length || isBusy.value) return;
  void router.push({
    path: "/checkout/payment",
    query: { addressId: String(selectedAddressId.value) },
  });
};

const getToken = async (): Promise<string> => {
  const {
    data: { session },
  } = await $supabase.auth.getSession();
  const token = session?.access_token;
  if (!token) throw new Error("User not authenticated");
  return token;
};

const loadAddresses = async () => {
  loadingAddresses.value = true;
  addressLoadError.value = null;
  try {
    const token = await getToken();
    const url = `${$config.public.supabaseUrl}/rest/v1/addresses?select=*&order=is_default.desc,created_at.desc`;
    const { data } = await axios.get(url, {
      headers: {
        apikey: $config.public.supabaseKey,
        Authorization: `Bearer ${token}`,
      },
    });

    addresses.value = Array.isArray(data) ? data : [];
    if (addresses.value.length > 0) {
      const def = addresses.value.find((a) => a.is_default) || addresses.value[0];
      selectedAddressId.value = def.id;
      mode.value = "select";
    } else {
      selectedAddressId.value = null;
      mode.value = "create";
    }
  } catch (e) {
    console.error("loadAddresses error:", e);
    addressLoadError.value = "دریافت آدرس‌های ذخیره‌شده با خطا مواجه شد. لطفاً دوباره تلاش کنید.";
  } finally {
    loadingAddresses.value = false;
    firstLoadDone.value = true;
    setGlobalLoading(false);
  }
};

onMounted(async () => {
  await cartStore.initializeCart();
  await cartStore.revalidate({ force: true });
  if (!authStore.profile) {
    await authStore.fetchUser();
  }
  personal.value.full_name = authStore.profile?.full_name || "";
  personal.value.phone = authStore.profile?.phone_number || "";
  await loadAddresses();
});

watch(
  () => authStore.isLoggedIn,
  (is) => {
    if (!is) router.replace({ path: "/login", query: { redirect: "/userInfo" } });
  },
);

const goAddNew = () => {
  editingAddressId.value = null;
  formInitialValues.value = emptyFormValues();
  mode.value = "create";
};

const startEditAddress = (addr: AddressRecord) => {
  editingAddressId.value = addr.id;
  const isSelf = isAddressSelfRecipient(addr, {
    full_name: personal.value.full_name,
    phone_number: personal.value.phone,
  });

  formInitialValues.value = {
    title: addr.title || "",
    province: addr.province || "",
    city: addr.city || "",
    street_address: addr.street_address || "",
    plaque: addr.plaque || "",
    unit: addr.unit || "",
    postal_code: addr.postal_code || "",
    email: addr.email || "",
    notSelfRecipient: !isSelf,
    recipient_name: isSelf ? "" : addr.recipient_name || "",
    phone: isSelf ? "" : addr.phone || "",
  };
  mode.value = "create";
};

const cancelForm = () => {
  editingAddressId.value = null;
  if (addresses.value.length > 0) {
    mode.value = "select";
  }
};

const handleSaveAddress = async (submitted: AddressSubmitPayload) => {
  if (savingAddress.value) return;
  savingAddress.value = true;
  try {
    const token = await getToken();

    // Sync profile full_name when self-recipient provided or updated it
    if (!submitted.notSelfRecipient) {
      const newName = submitted.recipient_name.trim();
      const oldName = authStore.profile?.full_name?.trim() || "";
      const userId = authStore.user?.id;
      if (userId && newName && newName !== oldName) {
        await $supabase.from("profiles").update({ full_name: newName }).eq("id", userId);
        await authStore.fetchUser();
        personal.value.full_name = newName;
      }
    }

    const makeDefault = addresses.value.length === 0 && !editingAddressId.value;

    const payload = {
      title: submitted.title,
      recipient_name: submitted.recipient_name,
      province: submitted.province,
      city: submitted.city,
      street_address: submitted.street_address,
      plaque: submitted.plaque,
      unit: submitted.unit,
      postal_code: submitted.postal_code,
      phone: submitted.phone,
      email: submitted.email,
      ...(makeDefault ? { is_default: true } : {}),
    };

    let saved: AddressRecord;

    if (editingAddressId.value) {
      const url = `${$config.public.supabaseUrl}/rest/v1/addresses?id=eq.${editingAddressId.value}`;
      const { data } = await axios.patch(url, payload, {
        headers: {
          apikey: $config.public.supabaseKey,
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
          Prefer: "return=representation",
        },
      });
      saved = data[0];
      const idx = addresses.value.findIndex((a) => a.id === editingAddressId.value);
      if (idx !== -1) addresses.value[idx] = saved;
      showToast("آدرس با موفقیت ویرایش شد.", "success");
    } else {
      const url = `${$config.public.supabaseUrl}/rest/v1/addresses`;
      const { data } = await axios.post(url, payload, {
        headers: {
          apikey: $config.public.supabaseKey,
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
          Prefer: "return=representation",
        },
      });
      saved = data[0];
      addresses.value.unshift(saved);
      showToast("آدرس با موفقیت ثبت شد.", "success");
    }

    selectedAddressId.value = saved.id;
    editingAddressId.value = null;
    mode.value = "select";
  } catch (e) {
    console.error("saveAddress error:", e);
    showToast("خطا در ثبت آدرس.", "error");
  } finally {
    savingAddress.value = false;
  }
};

const makeDefaultAddress = async (id: number) => {
  if (settingDefaultId.value !== null) return;
  settingDefaultId.value = id;
  try {
    const token = await getToken();

    await axios.patch(
      `${$config.public.supabaseUrl}/rest/v1/addresses`,
      { is_default: false },
      {
        headers: {
          apikey: $config.public.supabaseKey,
          Authorization: `Bearer ${token}`,
        },
        params: { user_id: `eq.${authStore.user?.id}`, is_default: "eq.true" },
      },
    );

    await axios.patch(
      `${$config.public.supabaseUrl}/rest/v1/addresses?id=eq.${id}`,
      { is_default: true },
      {
        headers: {
          apikey: $config.public.supabaseKey,
          Authorization: `Bearer ${token}`,
        },
      },
    );

    addresses.value = addresses.value.map((a) => ({ ...a, is_default: a.id === id }));
    selectedAddressId.value = id;
    showToast("آدرس پیش‌فرض به‌روزرسانی شد.", "success");
  } catch (e) {
    console.error("makeDefaultAddress error:", e);
    showToast("خطا در به‌روزرسانی آدرس پیش‌فرض.", "error");
  } finally {
    settingDefaultId.value = null;
  }
};

const askDeleteAddress = (id: number) => {
  addressIdToDelete.value = id;
  confirmDeleteOpen.value = true;
};

const deleteAddress = async () => {
  if (!addressIdToDelete.value || deletingAddress.value) return;
  deletingAddress.value = true;
  try {
    const token = await getToken();
    const id = addressIdToDelete.value;

    await axios.delete(`${$config.public.supabaseUrl}/rest/v1/addresses?id=eq.${id}`, {
      headers: {
        apikey: $config.public.supabaseKey,
        Authorization: `Bearer ${token}`,
      },
    });

    const wasDefault = addresses.value.find((a) => a.id === id)?.is_default;
    addresses.value = addresses.value.filter((a) => a.id !== id);

    if (selectedAddressId.value === id) {
      selectedAddressId.value = addresses.value[0]?.id ?? null;
    }

    if (wasDefault && addresses.value[0]) {
      await axios.patch(
        `${$config.public.supabaseUrl}/rest/v1/addresses?id=eq.${addresses.value[0].id}`,
        { is_default: true },
        {
          headers: {
            apikey: $config.public.supabaseKey,
            Authorization: `Bearer ${token}`,
          },
        },
      );
      addresses.value = addresses.value.map((a, i) => ({ ...a, is_default: i === 0 }));
    }

    if (addresses.value.length === 0) {
      mode.value = "create";
    }

    showToast("آدرس حذف شد.", "success");
    confirmDeleteOpen.value = false;
    addressIdToDelete.value = null;
  } catch (e: any) {
    const code = e?.response?.data?.code;
    if (code === "23503") {
      showToast("این آدرس در یک سفارش استفاده شده و قابل حذف نیست.", "error");
    } else {
      showToast("حذف آدرس با خطا مواجه شد.", "error");
    }
    console.error("deleteAddress error:", e);
  } finally {
    deletingAddress.value = false;
  }
};
</script>

<template>
  <div class="page-container py-6 pb-10 lg:py-8">
    <div v-if="!firstLoadDone || loadingAddresses" class="flex min-h-[45vh] items-center justify-center" aria-busy="true" aria-label="در حال بارگذاری اطلاعات ارسال">
      <AppLoader />
    </div>

    <div v-else>
      <CheckoutStepper :current-step="2" />

      <div class="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 class="page-title font-black text-stone-900">اطلاعات ارسال و فاکتور</h1>
        <NuxtLink
          to="/shoppingcard"
          class="inline-flex min-h-11 items-center gap-1.5 rounded-control px-3 text-xs font-bold text-primary hover:bg-brand-100 focus-visible:outline-2 focus-visible:outline-primary sm:text-sm">
          <v-icon icon="mdi-arrow-right" size="18" aria-hidden="true" />
          بازگشت به سبد خرید
        </NuxtLink>
      </div>

      <!-- Balanced 12-column desktop grid -->
      <div class="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start lg:gap-8">
        <!-- Right: Addresses / Error / Form -->
        <section class="min-w-0 lg:col-span-7" aria-label="مدیریت آدرس ارسال">
          <!-- Address fetch error state -->
          <div
            v-if="addressLoadError"
            role="alert"
            class="rounded-panel border-[1px] border-error/25 bg-brand-50 p-6">
            <UiEmptyState
              icon="mdi-map-marker-alert-outline"
              title="خطا در دریافت آدرس‌ها"
              :description="addressLoadError"
              action-label="تلاش مجدد"
              @action="loadAddresses" />
          </div>

          <!-- Select existing addresses -->
          <div v-else-if="mode === 'select'" class="flex flex-col gap-4">
            <div class="flex flex-wrap items-center justify-between gap-3">
              <h2 class="section-title text-stone-900">آدرس‌های شما</h2>
              <v-btn color="primary" variant="flat" height="44" @click="goAddNew">
                <v-icon start size="18" aria-hidden="true">mdi-plus</v-icon>
                افزودن آدرس جدید
              </v-btn>
            </div>

            <div class="flex flex-col gap-3" role="radiogroup" aria-label="انتخاب آدرس ارسال">
              <AddressCard
                v-for="addr in addresses"
                :key="addr.id"
                :address="addr"
                selectable
                :selected="selectedAddressId === addr.id"
                :busy="isBusy"
                @select="(id) => (selectedAddressId = id)"
                @edit="startEditAddress"
                @delete="askDeleteAddress"
                @set-default="makeDefaultAddress" />
            </div>
          </div>

          <!-- Create / Edit address form -->
          <div v-else class="rounded-panel border-[1px] border-brand-200 bg-[#fff] p-5 shadow-resting sm:p-6">
            <div class="mb-5 flex flex-wrap items-center justify-between gap-3">
              <h2 class="section-title text-stone-900">
                {{ editingAddressId ? "ویرایش آدرس" : "افزودن آدرس جدید" }}
              </h2>
              <v-btn v-if="addresses.length > 0" variant="text" height="44" @click="cancelForm">
                انتخاب از آدرس‌های موجود
              </v-btn>
            </div>

            <AddressForm
              :initial-values="formInitialValues"
              :editing="Boolean(editingAddressId)"
              :profile-name="personal.full_name"
              :profile-phone="personal.phone"
              :saving="savingAddress"
              :can-cancel="addresses.length > 0"
              @submit="handleSaveAddress"
              @cancel="cancelForm" />
          </div>
        </section>

        <!-- Left: Invoice summary -->
        <aside class="min-w-0 lg:col-span-5 lg:sticky lg:top-[calc(var(--header-height)+1rem)]">
          <div class="rounded-panel border-[1px] border-brand-200 bg-brand-50 p-5 shadow-resting sm:p-6">
            <h2 class="section-title mb-5 border-b border-dashed border-brand-200 pb-4 text-stone-900">فاکتور پرداخت</h2>

            <!-- Empty cart notice -->
            <div v-if="!cartStore.items || cartStore.items.length === 0" class="flex flex-col items-center gap-3 py-6 text-center">
              <v-icon icon="mdi-cart-off" size="40" class="text-brand-400" aria-hidden="true" />
              <p class="text-sm font-bold text-stone-800">سبد خرید شما خالی است</p>
              <p class="text-xs leading-body text-stone-600">برای مشاهده فاکتور، ابتدا محصولی به سبد خرید اضافه کنید.</p>
              <v-btn to="/products" color="primary" variant="flat" height="44">مشاهده محصولات</v-btn>
            </div>

            <!-- Populated invoice -->
            <div v-else class="flex flex-col gap-4">
              <ul class="flex flex-col gap-2.5 border-b border-brand-200/80 pb-4">
                <li v-for="item in cartStore.items" :key="item.variantId" class="flex items-start justify-between gap-3 text-xs">
                  <div class="min-w-0">
                    <p class="line-clamp-1 font-bold text-stone-800">
                      {{ item.name }} × {{ formatNumber(item.quantity) }}
                    </p>
                    <p v-if="item.unitPrice < item.price" class="mt-0.5 flex items-center gap-1.5">
                      <span class="text-stone-500 line-through">{{ formatNumber(item.price) }}</span>
                      <span class="rounded-full bg-error px-2 text-xs font-bold leading-5 text-[#fff]">
                        ٪{{ formatNumber(item.discountPercent) }}
                      </span>
                    </p>
                  </div>
                  <span class="shrink-0 font-bold text-stone-800 whitespace-nowrap">
                    {{ formatNumber(item.unitPrice * item.quantity) }} تومان
                  </span>
                </li>
              </ul>

              <div class="flex flex-col gap-3 text-sm">
                <div class="flex items-center justify-between gap-2 text-stone-600">
                  <span>قیمت کالاها ({{ formatNumber(cartStore.totalItems) }})</span>
                  <span class="font-bold text-stone-800 whitespace-nowrap">
                    {{ formatNumber(cartStore.totalPrice + cartStore.totalSavings) }} تومان
                  </span>
                </div>

                <div v-if="cartStore.totalSavings > 0" class="flex items-center justify-between gap-2 text-error">
                  <span>سود شما از تخفیف</span>
                  <span class="font-bold whitespace-nowrap">{{ formatNumber(cartStore.totalSavings) }} تومان</span>
                </div>

                <div class="flex items-start justify-between gap-3 text-stone-600">
                  <span class="shrink-0">هزینه ارسال</span>
                  <span class="text-end text-xs font-bold leading-5 text-stone-700">
                    <template v-if="selectedAddressId">
                      {{ business.shipping.cost || "پیش از نهایی شدن سفارش اعلام می‌شود" }}
                    </template>
                    <span v-else class="text-warning">انتخاب آدرس الزامی است</span>
                  </span>
                </div>
              </div>

              <div v-if="selectedAddress" class="rounded-input border-[1px] border-brand-200 bg-[#fff] p-3">
                <p class="text-xs font-bold text-stone-500">ارسال به:</p>
                <p class="mt-1 text-xs leading-5 font-bold text-stone-800 wrap-anywhere">
                  {{ formatAddressLine(selectedAddress) }}
                </p>
              </div>

              <div class="flex items-center justify-between gap-2 border-t border-brand-200 pt-4">
                <span class="text-base font-bold text-stone-900">جمع کالاها</span>
                <UiPriceTag :price="cartStore.totalPrice" :show-percent="false" size="lg" />
              </div>

              <div class="hidden lg:block">
                <v-btn
                  color="primary"
                  variant="flat"
                  height="48"
                  block
                  class="font-bold"
                  :disabled="!selectedAddressId || !cartStore.items.length || isBusy"
                  @click="proceedToPayment">
                  تأیید آدرس و ادامه به پرداخت
                  <v-icon end size="20" aria-hidden="true">mdi-chevron-left</v-icon>
                </v-btn>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>

    <!-- Sticky Mobile/Tablet Bottom Checkout Bar -->
    <div
      v-if="firstLoadDone && cartStore.items && cartStore.items.length > 0"
      data-testid="mobile-userinfo-checkout-bar"
      class="mobile-userinfo-bar sticky bottom-0 z-(--z-bottom-bar) w-full border-t border-brand-200 bg-[#fff]/95 px-4 pt-3 backdrop-blur-md lg:hidden">
      <div class="flex items-center justify-between gap-4">
        <div class="min-w-0">
          <p class="text-xs font-bold text-stone-600">جمع کالاها</p>
          <UiPriceTag :price="cartStore.totalPrice" :show-percent="false" size="sm" />
        </div>

        <v-btn
          color="primary"
          variant="flat"
          height="44"
          class="min-w-40 shrink-0 font-bold"
          :disabled="!selectedAddressId || !cartStore.items.length || isBusy"
          @click="proceedToPayment">
          ادامه به پرداخت
        </v-btn>
      </div>
    </div>

    <!-- Confirm Delete Address -->
    <UiConfirmDialog
      v-model="confirmDeleteOpen"
      title="حذف آدرس"
      message="آیا از حذف این آدرس مطمئن هستید؟ اگر این آدرس در سفارشی استفاده شده باشد، امکان حذف آن وجود ندارد."
      confirm-label="حذف آدرس"
      cancel-label="انصراف"
      tone="danger"
      :loading="deletingAddress"
      @confirm="deleteAddress" />
  </div>
</template>

<style scoped>
.mobile-userinfo-bar {
  padding-bottom: max(0.75rem, env(safe-area-inset-bottom));
}
</style>
