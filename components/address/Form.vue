<script setup lang="ts">
import { ref, computed, watch } from "vue";
import { normalizeIranMobile, mobileRule } from "~/utils/phone";
import {
  isValidIranPostalCode,
  normalizePostalCode,
  postalCodeRule,
  type AddressFormValues,
  type AddressSubmitPayload,
} from "~/utils/address";

const props = withDefaults(
  defineProps<{
    initialValues: Partial<AddressFormValues>;
    editing?: boolean;
    profileName?: string;
    profilePhone?: string;
    saving?: boolean;
    canCancel?: boolean;
  }>(),
  {
    editing: false,
    profileName: "",
    profilePhone: "",
    saving: false,
    canCancel: false,
  },
);

const emit = defineEmits<{
  submit: [payload: AddressSubmitPayload];
  cancel: [];
}>();

const makeEmpty = (v?: Partial<AddressFormValues>): AddressFormValues => ({
  title: v?.title ?? "",
  province: v?.province ?? "",
  city: v?.city ?? "",
  street_address: v?.street_address ?? "",
  plaque: v?.plaque ?? "",
  unit: v?.unit ?? "",
  postal_code: v?.postal_code ?? "",
  email: v?.email ?? "",
  recipient_name: v?.recipient_name ?? "",
  phone: v?.phone ?? "",
  notSelfRecipient: Boolean(v?.notSelfRecipient),
});

const localForm = ref<AddressFormValues>(makeEmpty(props.initialValues));

watch(
  () => props.initialValues,
  (next) => {
    localForm.value = makeEmpty(next);
  },
  { deep: true },
);

const requiredRule = (label: string) => (v: string) => Boolean(String(v ?? "").trim()) || `${label} الزامی است`;
const phoneRules = [mobileRule];
const postalRules = [postalCodeRule];

const needsContactPhone = computed(() => localForm.value.notSelfRecipient || !normalizeIranMobile(props.profilePhone));

const canSubmit = computed(() => {
  const f = localForm.value;
  const baseValid =
    f.title.trim() &&
    f.province.trim() &&
    f.city.trim() &&
    f.street_address.trim() &&
    f.plaque.trim() &&
    isValidIranPostalCode(f.postal_code);

  if (!baseValid) return false;

  if (f.notSelfRecipient) {
    return Boolean(f.recipient_name.trim() && normalizeIranMobile(f.phone));
  }
  const hasName = Boolean(props.profileName.trim());
  const hasPhone = needsContactPhone.value ? Boolean(normalizeIranMobile(f.phone)) : true;
  return hasName && hasPhone;
});

function onPostalInput(val: string) {
  localForm.value.postal_code = normalizePostalCode(val);
}

function handleSubmit() {
  if (!canSubmit.value || props.saving) return;

  const f = localForm.value;
  const finalRecipientName = f.notSelfRecipient ? f.recipient_name.trim() : props.profileName.trim();
  const rawPhone = needsContactPhone.value ? f.phone : props.profilePhone;
  const finalPhone = normalizeIranMobile(rawPhone) || "";
  const postalCode = normalizePostalCode(f.postal_code);

  if (!finalRecipientName || !finalPhone || !isValidIranPostalCode(postalCode)) return;

  emit("submit", {
    title: f.title.trim(),
    province: f.province.trim(),
    city: f.city.trim(),
    street_address: f.street_address.trim(),
    plaque: f.plaque.trim(),
    unit: f.unit.trim() || null,
    postal_code: postalCode,
    email: f.email.trim() || null,
    notSelfRecipient: f.notSelfRecipient,
    recipient_name: finalRecipientName,
    phone: finalPhone,
  });
}
</script>

<template>
  <form class="flex flex-col gap-4" novalidate @submit.prevent="handleSubmit">
    <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
      <v-text-field
        v-model="localForm.province"
        label="استان *"
        variant="outlined"
        density="comfortable"
        :rules="[requiredRule('استان')]"
        hide-details="auto"
        required />

      <v-text-field
        v-model="localForm.city"
        label="شهر / شهرستان *"
        variant="outlined"
        density="comfortable"
        :rules="[requiredRule('شهر')]"
        hide-details="auto"
        required />

      <div class="md:col-span-2">
        <v-text-field
          v-model="localForm.street_address"
          label="آدرس کامل *"
          variant="outlined"
          density="comfortable"
          :rules="[requiredRule('آدرس کامل')]"
          hide-details="auto"
          required />
      </div>

      <v-text-field
        v-model="localForm.plaque"
        label="پلاک *"
        variant="outlined"
        density="comfortable"
        :rules="[requiredRule('پلاک')]"
        hide-details="auto"
        required />

      <v-text-field
        v-model="localForm.unit"
        label="واحد (اختیاری)"
        variant="outlined"
        density="comfortable"
        hide-details="auto" />

      <v-text-field
        :model-value="localForm.postal_code"
        label="کد پستی *"
        type="text"
        inputmode="numeric"
        maxlength="10"
        dir="ltr"
        variant="outlined"
        density="comfortable"
        :rules="postalRules"
        hide-details="auto"
        placeholder="1745693993"
        required
        @update:model-value="onPostalInput" />

      <v-text-field
        v-model="localForm.title"
        label="عنوان آدرس (منزل، محل کار و...) *"
        variant="outlined"
        density="comfortable"
        :rules="[requiredRule('عنوان آدرس')]"
        hide-details="auto"
        required />
    </div>

    <!-- Recipient toggle -->
    <div class="rounded-input border-[1px] border-brand-200 bg-brand-50 px-4 py-2">
      <v-switch
        v-model="localForm.notSelfRecipient"
        color="primary"
        density="compact"
        hide-details
        label="گیرنده خودم نیستم" />
    </div>

    <div v-if="localForm.notSelfRecipient || needsContactPhone" class="grid grid-cols-1 gap-4 md:grid-cols-2">
      <v-text-field
        v-if="localForm.notSelfRecipient"
        v-model="localForm.recipient_name"
        label="نام و نام خانوادگی گیرنده *"
        variant="outlined"
        density="comfortable"
        :rules="[requiredRule('نام گیرنده')]"
        hide-details="auto"
        required />

      <v-text-field
        v-if="needsContactPhone"
        v-model="localForm.phone"
        :label="localForm.notSelfRecipient ? 'شماره موبایل گیرنده *' : 'شماره موبایل برای تماس *'"
        type="tel"
        inputmode="numeric"
        dir="ltr"
        variant="outlined"
        density="comfortable"
        :rules="phoneRules"
        validate-on="blur"
        hide-details="auto"
        placeholder="09123456789"
        required />
    </div>

    <v-text-field
      v-model="localForm.email"
      label="ایمیل (اختیاری)"
      type="email"
      dir="ltr"
      variant="outlined"
      density="comfortable"
      hide-details="auto" />

    <div class="flex flex-wrap items-center gap-3 pt-2">
      <v-btn
        type="submit"
        color="primary"
        variant="flat"
        height="48"
        class="px-6 font-bold"
        :loading="saving"
        :disabled="!canSubmit || saving">
        {{ editing ? "ذخیره تغییرات آدرس" : "ثبت آدرس" }}
      </v-btn>

      <v-btn
        v-if="canCancel"
        type="button"
        variant="text"
        height="44"
        :disabled="saving"
        @click="emit('cancel')">
        انصراف
      </v-btn>
    </div>
  </form>
</template>
