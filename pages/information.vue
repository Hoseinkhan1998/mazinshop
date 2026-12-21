<script setup lang="ts">
import { ref, computed, onMounted, watch } from "vue";
import { useRouter } from "vue-router";
import axios from "axios";
import { useAuthStore } from "~/stores/auth";
import { useCartStore } from "~/stores/cart";
import { useToast } from "~/composables/useToast";
import { useGlobalLoading } from "~/composables/useGlobalLoading";
import { normalizeIranMobile, optionalMobileRule } from "~/utils/phone";
import {
  isAddressSelfRecipient,
  type AddressRecord,
  type AddressFormValues,
  type AddressSubmitPayload,
} from "~/utils/address";

definePageMeta({
  middleware: "authenticated",
});

useHead({
  title: "اطلاعات حساب کاربری | مزین شاپ",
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
const mode = ref<"list" | "create">("list");
const editingAddressId = ref<number | null>(null);

const personalFullName = ref(authStore.profile?.full_name || "");
const personalPhone = ref(authStore.profile?.phone_number || "");
const personalNameError = ref("");
const savingPersonal = ref(false);

const savingAddress = ref(false);
const deletingAddress = ref(false);
const settingDefaultId = ref<number | null>(null);

const confirmDeleteOpen = ref(false);
const addressIdToDelete = ref<number | null>(null);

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

const isBusy = computed(() => savingAddress.value || deletingAddress.value || settingDefaultId.value !== null);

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
    mode.value = addresses.value.length > 0 ? "list" : "create";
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
  if (!authStore.profile) {
    await authStore.fetchUser();
  }
  personalFullName.value = authStore.profile?.full_name || "";
  personalPhone.value = authStore.profile?.phone_number || "";
  await loadAddresses();
});

watch(
  () => authStore.isLoggedIn,
  (is) => {
    if (!is) router.replace({ path: "/login", query: { redirect: "/information" } });
  },
);

watch(
  () => authStore.profile,
  (profile) => {
    if (!profile) return;
    if (!personalFullName.value && profile.full_name) {
      personalFullName.value = profile.full_name;
    }
    if (!personalPhone.value && profile.phone_number) {
      personalPhone.value = profile.phone_number;
    }
  },
  { immediate: true },
);

const savePersonalInfo = async () => {
  personalNameError.value = "";
  const trimmedName = personalFullName.value.trim();

  if (!trimmedName) {
    personalNameError.value = "لطفاً نام و نام خانوادگی خود را وارد کنید.";
    showToast("لطفاً نام و نام خانوادگی خود را وارد کنید.", "error");
    return;
  }

  const phoneNorm = personalPhone.value.trim() ? normalizeIranMobile(personalPhone.value) : null;
  if (personalPhone.value.trim() && !phoneNorm) {
    showToast("شماره موبایل نامعتبر است (مثال: 09123456789).", "error");
    return;
  }

  if (savingPersonal.value) return;
  savingPersonal.value = true;
  try {
    const {
      data: { session },
    } = await $supabase.auth.getSession();
    if (!session?.user) throw new Error("User not authenticated");

    const { error } = await $supabase
      .from("profiles")
      .update({ full_name: trimmedName, phone_number: phoneNorm })
      .eq("id", session.user.id);

    if (error) throw error;

    personalFullName.value = trimmedName;
    personalPhone.value = phoneNorm || "";
    await authStore.fetchUser();
    showToast("اطلاعات فردی با موفقیت ذخیره شد.", "success");
  } catch (e) {
    console.error("savePersonalInfo error:", e);
    showToast("خطا در ذخیره اطلاعات فردی.", "error");
  } finally {
    savingPersonal.value = false;
  }
};

const goAddNew = () => {
  editingAddressId.value = null;
  formInitialValues.value = emptyFormValues();
  mode.value = "create";
};

const startEditAddress = (addr: AddressRecord) => {
  editingAddressId.value = addr.id;
  const isSelf = isAddressSelfRecipient(addr, {
    full_name: personalFullName.value,
    phone_number: personalPhone.value,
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
    mode.value = "list";
  }
};

const handleSaveAddress = async (submitted: AddressSubmitPayload) => {
  if (savingAddress.value) return;
  savingAddress.value = true;
  try {
    const token = await getToken();

    // Sync profile full_name when self-recipient provided or changed it
    if (!submitted.notSelfRecipient) {
      const newName = submitted.recipient_name.trim();
      const oldName = authStore.profile?.full_name?.trim() || "";
      const userId = authStore.user?.id;
      if (userId && newName && newName !== oldName) {
        const { error: profErr } = await $supabase.from("profiles").update({ full_name: newName }).eq("id", userId);
        if (!profErr) {
          personalFullName.value = newName;
          await authStore.fetchUser();
        }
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
      const saved = data[0];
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
      addresses.value.unshift(data[0]);
      showToast("آدرس با موفقیت ثبت شد.", "success");
    }

    editingAddressId.value = null;
    mode.value = "list";
  } catch (e) {
    console.error("saveAddress error:", e);
    showToast("خطا در ثبت/ویرایش آدرس.", "error");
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

    if (addresses.value.length === 0) {
      editingAddressId.value = null;
      formInitialValues.value = emptyFormValues();
      mode.value = "create";
    } else if (wasDefault) {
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
  <div class="min-h-[100dvh] bg-brand-50/40">
    <div v-if="!firstLoadDone || loadingAddresses" class="flex min-h-[100dvh] items-center justify-center" aria-busy="true" aria-label="در حال بارگذاری حساب کاربری">
      <AppLoader />
    </div>

    <ClientOnly v-else>
      <div class="grid min-h-[100dvh] grid-cols-1 lg:grid-cols-12">
        <!-- Main Content -->
        <div class="flex min-w-0 flex-col px-4 py-5 sm:px-6 lg:col-span-7 lg:px-10 lg:py-8">
          <!-- In-flow Top Bar -->
          <div class="mb-6 flex flex-wrap items-center justify-between gap-3">
            <h1 class="page-title font-black text-stone-900">اطلاعات حساب کاربری</h1>
            <NuxtLink
              to="/"
              class="inline-flex min-h-11 items-center gap-2 rounded-control border-[1px] border-brand-200 bg-[#fff] px-4 text-xs font-bold text-stone-700 shadow-resting transition-colors hover:border-primary hover:bg-brand-50 hover:text-primary focus-visible:outline-2 focus-visible:outline-primary sm:text-sm motion-reduce:transition-none">
              <v-icon icon="mdi-arrow-right" size="18" aria-hidden="true" />
              بازگشت به خانه
            </NuxtLink>
          </div>

          <!-- Personal Info Card -->
          <section class="mb-6 rounded-panel border-[1px] border-brand-200 bg-[#fff] p-5 shadow-resting sm:p-6" aria-labelledby="personal-info-heading">
            <h2 id="personal-info-heading" class="section-title mb-4 text-stone-900">اطلاعات فردی</h2>

            <form class="flex flex-col gap-4" novalidate @submit.prevent="savePersonalInfo">
              <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <v-text-field
                  v-model="personalFullName"
                  label="نام و نام خانوادگی *"
                  variant="outlined"
                  density="comfortable"
                  :error="Boolean(personalNameError)"
                  :error-messages="personalNameError"
                  hide-details="auto"
                  required />

                <v-text-field
                  v-model="personalPhone"
                  label="شماره موبایل (اختیاری)"
                  type="tel"
                  inputmode="numeric"
                  dir="ltr"
                  placeholder="09123456789"
                  :rules="[optionalMobileRule]"
                  validate-on="blur"
                  variant="outlined"
                  density="comfortable"
                  hide-details="auto" />
              </div>

              <div>
                <v-btn
                  type="submit"
                  color="primary"
                  variant="flat"
                  height="48"
                  class="px-6 font-bold"
                  :disabled="!personalFullName.trim().length || savingPersonal"
                  :loading="savingPersonal">
                  ذخیره تغییرات
                </v-btn>
              </div>
            </form>
          </section>

          <!-- Addresses Section -->
          <section aria-label="آدرس‌های ذخیره‌شده">
            <!-- Fetch Error State -->
            <div v-if="addressLoadError" role="alert" class="rounded-panel border-[1px] border-error/25 bg-[#fff] p-6">
              <UiEmptyState
                icon="mdi-map-marker-alert-outline"
                title="خطا در دریافت آدرس‌ها"
                :description="addressLoadError"
                action-label="تلاش مجدد"
                @action="loadAddresses" />
            </div>

            <!-- List Mode -->
            <div v-else-if="mode === 'list'" class="flex flex-col gap-4">
              <div class="flex flex-wrap items-center justify-between gap-3">
                <h2 class="section-title text-stone-900">آدرس‌های شما</h2>
                <v-btn color="primary" variant="flat" height="44" @click="goAddNew">
                  <v-icon start size="18" aria-hidden="true">mdi-plus</v-icon>
                  افزودن آدرس جدید
                </v-btn>
              </div>

              <div class="flex flex-col gap-3">
                <AddressCard
                  v-for="addr in addresses"
                  :key="addr.id"
                  :address="addr"
                  :busy="isBusy"
                  @edit="startEditAddress"
                  @delete="askDeleteAddress"
                  @set-default="makeDefaultAddress" />
              </div>
            </div>

            <!-- Create / Edit Mode -->
            <div v-else class="rounded-panel border-[1px] border-brand-200 bg-[#fff] p-5 shadow-resting sm:p-6">
              <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
                <h2 class="section-title text-stone-900">
                  {{ editingAddressId ? "ویرایش آدرس" : "افزودن آدرس جدید" }}
                </h2>
                <v-btn v-if="addresses.length > 0" variant="text" height="44" @click="cancelForm">
                  آدرس‌های موجود
                </v-btn>
              </div>

              <p v-if="addresses.length === 0" class="mb-4 text-xs leading-body text-stone-600 sm:text-sm">
                شما هنوز آدرسی ثبت نکرده‌اید. برای تکمیل اطلاعات حساب، اولین آدرس خود را وارد کنید.
              </p>

              <AddressForm
                :initial-values="formInitialValues"
                :editing="Boolean(editingAddressId)"
                :profile-name="personalFullName"
                :profile-phone="personalPhone"
                :saving="savingAddress"
                :can-cancel="addresses.length > 0"
                @submit="handleSaveAddress"
                @cancel="cancelForm" />
            </div>
          </section>
        </div>

        <!-- Decorative Side Panel -->
        <div class="relative hidden lg:col-span-5 lg:block">
          <div class="sticky top-0 h-[100dvh] w-full overflow-hidden bg-brand-900">
            <img src="/images/login2.png" alt="" aria-hidden="true" class="h-full w-full object-cover object-center" />
            <div aria-hidden="true" class="absolute inset-0 bg-gradient-to-t from-brand-900/35 to-transparent"></div>
          </div>
        </div>
      </div>
    </ClientOnly>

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
