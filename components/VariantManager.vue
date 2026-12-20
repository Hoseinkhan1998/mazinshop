<script setup lang="ts">
import { ref, onMounted, computed, watch, nextTick } from "vue";
import { useProductStore } from "~/stores/products";
import { useTypesStore } from "~/stores/types";
import type { ProductVariant } from "~/types/Product";
import { useToast } from "~/composables/useToast";
import type { VForm } from "vuetify/components";

const props = defineProps<{ productId: number }>();

const productStore = useProductStore();
const typesStore = useTypesStore();
const { trigger: showToast } = useToast();

const isSubmitting = ref(false);
const editingVariant = ref<ProductVariant | null>(null);
const isEditMode = computed(() => !!editingVariant.value);

const optionsForAttributes = ref<Record<number, string[]>>({});

const product = computed(() => productStore.products.find((p) => p.id === props.productId));

const relevantAttributes = computed(() => {
  if (!product.value) return [];
  const productType = typesStore.types.find((t) => t.id === product.value?.type_id);
  return productType?.attributes || [];
});

const initialFormState = () => ({
  price: 0,
  stock_quantity: 0,
  attributes: {} as Record<string, string>,
  discount_percent: 0 as number,
  discounted_price: null as number | null,
  pin_to_home_discount: false,
});

const variantForm = ref(initialFormState());

// ------------------------
// ✅ UI input states (for live thousand separators)
// ------------------------
const priceInput = ref<string>("");
const discountPercentInput = ref<string>(""); // فقط عدد 0..100
const discountedPriceInput = ref<string>("");

const lastDiscountEdited = ref<"percent" | "discounted">("percent");

// helpers
const digitsOnly = (s: string) => (s || "").toString().replace(/[^\d]/g, "");
const parseNumber = (s: string): number | null => {
  const d = digitsOnly(s);
  if (!d) return null;
  const n = Number(d);
  return Number.isFinite(n) ? n : null;
};
const formatNumber = (n: number) => {
  if (!Number.isFinite(n)) return "";
  return Math.max(0, Math.trunc(n)).toLocaleString("en-US"); // سه‌رقمی
};
const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

const discountsDisabled = computed(() => !variantForm.value.price || variantForm.value.price <= 0);

// sync functions (بدون شکستن قوانین)
const applyFromPercent = () => {
  if (discountsDisabled.value) return;

  const price = variantForm.value.price;
  const percent = clamp(Number(variantForm.value.discount_percent || 0), 0, 100);

  variantForm.value.discount_percent = percent;
  discountPercentInput.value = percent === 0 ? "" : String(percent);

  if (percent === 0) {
    variantForm.value.discounted_price = null;
    discountedPriceInput.value = "";
    return;
  }

  const discounted = Math.round((price * (100 - percent)) / 100);
  const safeDiscounted = clamp(discounted, 0, price);

  variantForm.value.discounted_price = safeDiscounted;
  discountedPriceInput.value = formatNumber(safeDiscounted);
};

const applyFromDiscounted = () => {
  if (discountsDisabled.value) return;

  const price = variantForm.value.price;
  const discounted = variantForm.value.discounted_price;

  if (discounted == null) {
    variantForm.value.discount_percent = 0;
    discountPercentInput.value = "";
    return;
  }

  const safeDiscounted = clamp(discounted, 0, price);
  variantForm.value.discounted_price = safeDiscounted;
  discountedPriceInput.value = formatNumber(safeDiscounted);

  const percent = price > 0 ? Math.round(((price - safeDiscounted) / price) * 100) : 0;
  const safePercent = clamp(percent, 0, 100);

  variantForm.value.discount_percent = safePercent;
  discountPercentInput.value = safePercent === 0 ? "" : String(safePercent);

  // اگر قیمت پس از تخفیف == قیمت اصلی شد، تخفیف رو خنثی کن (اختیاری ولی تمیز)
  if (safeDiscounted === price) {
    variantForm.value.discount_percent = 0;
    discountPercentInput.value = "";
    variantForm.value.discounted_price = null;
    discountedPriceInput.value = "";
  }
};

// input handlers
const onPriceInput = (val: string) => {
  const n = parseNumber(val);

  if (n == null) {
    priceInput.value = "";
    variantForm.value.price = 0;

    // پاک کردن تخفیف‌ها چون قیمت نداریم
    variantForm.value.discount_percent = 0;
    discountPercentInput.value = "";
    variantForm.value.discounted_price = null;
    discountedPriceInput.value = "";
    return;
  }

  const safe = Math.max(0, Math.trunc(n));
  variantForm.value.price = safe;
  priceInput.value = formatNumber(safe);

  // وقتی قیمت عوض شد، تخفیف‌ها رو دوباره با آخرین منبع تغییر sync کن
  nextTick(() => {
    if (lastDiscountEdited.value === "percent") applyFromPercent();
    else applyFromDiscounted();
  });
};

const onDiscountPercentInput = (val: string) => {
  lastDiscountEdited.value = "percent";

  if (discountsDisabled.value) {
    discountPercentInput.value = "";
    variantForm.value.discount_percent = 0;
    return;
  }

  const n = parseNumber(val);
  if (n == null) {
    discountPercentInput.value = "";
    variantForm.value.discount_percent = 0;
    variantForm.value.discounted_price = null;
    discountedPriceInput.value = "";
    return;
  }

  const safe = clamp(Math.trunc(n), 0, 100);
  variantForm.value.discount_percent = safe;
  discountPercentInput.value = safe === 0 ? "" : String(safe);

  applyFromPercent();
};

const onDiscountedPriceInput = (val: string) => {
  lastDiscountEdited.value = "discounted";

  if (discountsDisabled.value) {
    discountedPriceInput.value = "";
    variantForm.value.discounted_price = null;
    return;
  }

  const n = parseNumber(val);
  if (n == null) {
    discountedPriceInput.value = "";
    variantForm.value.discounted_price = null;
    variantForm.value.discount_percent = 0;
    discountPercentInput.value = "";
    return;
  }

  const price = variantForm.value.price;
  const safe = clamp(Math.trunc(n), 0, price);

  variantForm.value.discounted_price = safe;
  discountedPriceInput.value = formatNumber(safe);

  applyFromDiscounted();
};

// ✅ اگر تخفیف حذف شد یا نامعتبر بود، تیک "نمایش در صفحه اول" هم برداشته شود
watch(
  () => [variantForm.value.discount_percent, variantForm.value.discounted_price],
  ([percent, discounted]) => {
    if (!percent || Number(percent) <= 0 || discounted == null) {
      variantForm.value.pin_to_home_discount = false;
    }
  }
);

// ------------------------
// existing code
// ------------------------
const formatAttributes = (attrs: Record<string, string>): string => {
  return Object.entries(attrs)
    .map(([key, value]) => `${key}: ${value}`)
    .join(" - ");
};

onMounted(async () => {
  if (product.value) {
    optionsForAttributes.value = await typesStore.fetchOptionsForType(product.value.type_id);
  }
});

watch(
  relevantAttributes,
  (newAttrs) => {
    if (!isEditMode.value) {
      const newAttributeKeys: Record<string, string> = {};
      newAttrs.forEach((attr) => {
        newAttributeKeys[attr.name] = "";
      });
      variantForm.value.attributes = newAttributeKeys;
    }
  },
  { immediate: true }
);

const formRef = ref<VForm | null>(null);

const startEditing = (variant: ProductVariant) => {
  editingVariant.value = variant;

  // اطمینان از اینکه تمام کلیدهای ویژگی‌ها وجود دارند (حتی اگر در نسخه ذخیره شده نباشند)
  const initializedAttributes: Record<string, string> = {};
  relevantAttributes.value.forEach((attr) => {
    initializedAttributes[attr.name] = "";
  });

  variantForm.value = {
    price: Number(variant.price) || 0,
    stock_quantity: Number(variant.stock_quantity) || 0,
    attributes: { ...initializedAttributes, ...variant.attributes },
    discount_percent: Number((variant as any).discount_percent ?? 0) || 0,
    discounted_price: (variant as any).discounted_price != null ? Number((variant as any).discounted_price) : null,
    pin_to_home_discount: !!(variant as any).pin_to_home_discount,
  };

  // پر کردن ورودی‌های نمایشی
  priceInput.value = variantForm.value.price ? formatNumber(variantForm.value.price) : "";
  if (variantForm.value.discount_percent > 0) {
    discountPercentInput.value = String(variantForm.value.discount_percent);
  } else {
    discountPercentInput.value = "";
  }
  if (variantForm.value.discounted_price != null) {
    discountedPriceInput.value = formatNumber(variantForm.value.discounted_price);
  } else {
    discountedPriceInput.value = "";
  }

  // اگر یکی از این دو پر بود، منبع sync را همان قرار بده
  if (variantForm.value.discounted_price != null) lastDiscountEdited.value = "discounted";
  else lastDiscountEdited.value = "percent";

  nextTick(() => {
    formRef.value?.validate();
  });
};

const cancelEdit = () => {
  editingVariant.value = null;

  const newAttributeKeys: Record<string, string> = {};
  relevantAttributes.value.forEach((attr) => {
    newAttributeKeys[attr.name] = "";
  });

  variantForm.value = { ...initialFormState(), attributes: newAttributeKeys, pin_to_home_discount: false };

  // ریست ورودی‌ها
  priceInput.value = "";
  discountPercentInput.value = "";
  discountedPriceInput.value = "";
  lastDiscountEdited.value = "percent";
  nextTick(() => {
    formRef.value?.resetValidation();
  });
};

const deleteDialog = ref(false);
const variantToDelete = ref<ProductVariant | null>(null);

const handleDelete = (variant: ProductVariant) => {
  variantToDelete.value = variant;
  deleteDialog.value = true;
};

const confirmDeleteVariant = async () => {
  if (!variantToDelete.value || !product.value || isSubmitting.value) return;
  isSubmitting.value = true;
  try {
    await productStore.deleteVariant(variantToDelete.value.id, product.value.id);
    showToast("نسخه با موفقیت حذف شد.", "success");
    deleteDialog.value = false;
    variantToDelete.value = null;
  } catch (error) {
    showToast("خطا در حذف نسخه.", "error");
  } finally {
    isSubmitting.value = false;
  }
};

const validateAndDuplicate = async () => {
  const { valid } = (await formRef.value?.validate()) || { valid: false };
  if (!valid) return;
  if (!product.value) return;

  // جلوگیری از duplicate variant فقط بر اساس attributes (مثل قبل)
  const sortedAttributes = Object.fromEntries(Object.entries(variantForm.value.attributes).sort());
  const newVariantAttrsString = JSON.stringify(sortedAttributes);

  const existingVariants = product.value.product_variants || [];
  const isDuplicate = existingVariants.some((variant) => {
    const existingSortedAttributes = Object.fromEntries(Object.entries(variant.attributes).sort());
    return JSON.stringify(existingSortedAttributes) === newVariantAttrsString;
  });

  if (isDuplicate) {
    showToast("نسخه‌ای با این ویژگی‌های دقیق از قبل برای این محصول وجود دارد.", "error");
    return false;
  }
  return true;
};
const handleDuplicate = async () => {
  const { valid } = (await formRef.value?.validate()) || { valid: false };
  if (!valid) return;
  if (!product.value) return;

  isSubmitting.value = true;
  try {
    const isValidToDuplicate = await validateAndDuplicate();
    if (!isValidToDuplicate) return;

    const dataToSend = {
      ...variantForm.value,
      discount_percent: variantForm.value.discount_percent || 0,
      discounted_price: variantForm.value.discounted_price != null ? Number(variantForm.value.discounted_price) : null,
    };
    await productStore.addVariant(product.value.id, dataToSend);
    cancelEdit();
    showToast("نسخه جدید با موفقیت اضافه شد.", "success");
  } catch (error) {
    showToast("عملیات با خطا مواجه شد.", "error");
  } finally {
    isSubmitting.value = false;
  }
};

const handleSubmit = async () => {
  const { valid } = (await formRef.value?.validate()) || { valid: false };
  if (!valid) return;
  if (!product.value) return;

  // جلوگیری از duplicate variant فقط بر اساس attributes (مثل قبل)
  const sortedAttributes = Object.fromEntries(Object.entries(variantForm.value.attributes).sort());
  const newVariantAttrsString = JSON.stringify(sortedAttributes);

  const existingVariants = product.value.product_variants || [];
  const isDuplicate = existingVariants.some((variant) => {
    if (isEditMode.value && variant.id === editingVariant.value?.id) return false;
    const existingSortedAttributes = Object.fromEntries(Object.entries(variant.attributes).sort());
    return JSON.stringify(existingSortedAttributes) === newVariantAttrsString;
  });

  if (isDuplicate) {
    showToast("نسخه‌ای با این ویژگی‌های دقیق از قبل برای این محصول وجود دارد.", "error");
    return;
  }

  const price = Number(variantForm.value.price) || 0;
  let percent = clamp(Number(variantForm.value.discount_percent || 0), 0, 100);
  let discounted = variantForm.value.discounted_price != null ? Number(variantForm.value.discounted_price) : null;

  if (!price || price <= 0) {
    percent = 0;
    discounted = null;
  } else {
    if (discounted != null) discounted = clamp(discounted, 0, price);
    if (percent === 0) discounted = null;
    if (discounted === price) {
      percent = 0;
      discounted = null;
    }
    // اگر discounted پر بود ولی percent 0 شد، دوباره percent بساز
    if (discounted != null && percent === 0) {
      percent = Math.round(((price - discounted) / price) * 100);
      percent = clamp(percent, 0, 100);
      if (percent === 0) discounted = null;
    }
  }

  isSubmitting.value = true;
  try {
    const wantsPin = !!variantForm.value.pin_to_home_discount;
    const dataToSend = {
      ...variantForm.value,
      attributes: sortedAttributes,
      discount_percent: percent,
      discounted_price: discounted,
      pin_to_home_discount: wantsPin ? false : false,
    };

    if (isEditMode.value && editingVariant.value) {
      await productStore.updateVariant(editingVariant.value.id, dataToSend);

      if (wantsPin) {
        await productStore.setHomeDiscountPinnedVariant(editingVariant.value.id);
        await productStore.fetchProducts(true); // برای اینکه UI هم آپدیت شود
      } else {
      }

      showToast("نسخه با موفقیت ویرایش شد.", "success");
    } else {
      const created = await productStore.addVariant(product.value.id, dataToSend);

      if (wantsPin && created?.id) {
        await productStore.setHomeDiscountPinnedVariant(created.id);
        await productStore.fetchProducts(true);
      }

      showToast("نسخه جدید با موفقیت اضافه شد.", "success");
    }

    cancelEdit();
  } catch (error) {
    showToast("عملیات با خطا مواجه شد.", "error");
    console.error(error);
  } finally {
    isSubmitting.value = false;
  }
};
</script>

<template>
  <div v-if="product" class="rounded-card border-[1px] border-dashed border-brand-300 bg-brand-50/40 p-4 sm:p-5">
    <h3 class="mb-4 text-center text-lg font-bold text-stone-900">مدیریت نسخه‌ها برای: {{ product.title }}</h3>

    <ul v-if="product.product_variants && product.product_variants.length > 0" class="mb-5 flex flex-col divide-y divide-brand-200 rounded-input border-[1px] border-brand-200 bg-[#fff]">
      <li v-for="variant in product.product_variants" :key="variant.id" class="flex flex-wrap items-center justify-between gap-3 p-3">
        <div class="min-w-0 flex-1">
          <p class="text-sm font-bold text-stone-900">{{ formatAttributes(variant.attributes) || "نسخهٔ پیش‌فرض" }}</p>
          <div class="mt-1 flex flex-wrap items-center gap-2 text-xs text-stone-600">
            <span>قیمت: {{ Number(variant.price).toLocaleString("fa-IR") }} تومان</span>
            <span>موجودی: {{ Number(variant.stock_quantity).toLocaleString("fa-IR") }} عدد</span>
            <span v-if="Number((variant as any).discount_percent || 0) > 0" class="rounded-full bg-error px-2 py-0.5 text-xs font-bold text-[#fff]">
              {{ Number((variant as any).discount_percent || 0).toLocaleString("fa-IR") }}٪ تخفیف
            </span>
            <span v-if="(variant as any).discounted_price != null && Number((variant as any).discount_percent || 0) > 0" class="font-bold text-error">
              جدید: {{ Number((variant as any).discounted_price).toLocaleString("fa-IR") }} تومان
            </span>
          </div>
        </div>

        <div class="flex items-center gap-1">
          <button
            type="button"
            aria-label="ویرایش نسخه"
            class="flex h-11 w-11 items-center justify-center rounded-control text-primary cursor-pointer hover:bg-brand-100 focus-visible:outline-2 focus-visible:outline-primary"
            @click="startEditing(variant)">
            <v-icon icon="mdi-pencil-outline" size="20" aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label="حذف نسخه"
            class="flex h-11 w-11 items-center justify-center rounded-control text-error cursor-pointer hover:bg-error/10 focus-visible:outline-2 focus-visible:outline-primary"
            @click="handleDelete(variant)">
            <v-icon icon="mdi-delete-outline" size="20" aria-hidden="true" />
          </button>
        </div>
      </li>
    </ul>
    <p v-else class="mb-5 rounded-input border border-dashed border-brand-300 bg-[#fff] py-6 text-center text-sm text-stone-500">
      هنوز هیچ نسخه‌ای برای این محصول تعریف نشده است.
    </p>

    <h4 class="mb-4 text-base font-bold text-stone-900">{{ isEditMode ? "ویرایش نسخه" : "افزودن نسخه جدید" }}</h4>
    <v-form ref="formRef" class="flex flex-col gap-4" @submit.prevent="handleSubmit">
      <div v-for="attr in relevantAttributes" :key="attr.id">
        <v-autocomplete
          v-model="variantForm.attributes[attr.name]"
          :items="optionsForAttributes[attr.id] || []"
          :label="attr.name"
          density="comfortable"
          variant="outlined"
          hide-details="auto"
          required
          :rules="[(v) => !!v || `${attr.name} الزامی است`]" />
      </div>

      <v-text-field
        :model-value="priceInput"
        label="قیمت اصلی (تومان)"
        inputmode="numeric"
        type="text"
        dir="ltr"
        density="comfortable"
        variant="outlined"
        hide-details="auto"
        required
        :rules="[(v) => (!!variantForm.price && variantForm.price > 0) || 'قیمت باید معتبر باشد']"
        @update:model-value="onPriceInput" />

      <p class="text-xs font-bold text-stone-600">در صورت داشتن تخفیف، فیلدهای زیر را تکمیل کنید (تخفیف بالای ۴۰٪ نشان ویژه می‌گیرد):</p>

      <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <v-text-field
          :model-value="discountPercentInput"
          label="درصد تخفیف (۰ تا ۱۰۰)"
          inputmode="numeric"
          type="text"
          dir="ltr"
          density="comfortable"
          variant="outlined"
          hide-details="auto"
          :disabled="discountsDisabled"
          @update:model-value="onDiscountPercentInput" />

        <v-text-field
          :model-value="discountedPriceInput"
          label="قیمت پس از تخفیف (تومان)"
          inputmode="numeric"
          type="text"
          dir="ltr"
          density="comfortable"
          variant="outlined"
          hide-details="auto"
          :disabled="discountsDisabled"
          @update:model-value="onDiscountedPriceInput" />
      </div>

      <div class="flex flex-wrap items-center gap-2 rounded-input border-[1px] border-brand-200 bg-[#fff] px-3 py-2">
        <v-checkbox
          v-model="variantForm.pin_to_home_discount"
          label="نمایش در صفحه اول"
          color="primary"
          density="compact"
          hide-details
          :disabled="!variantForm.discounted_price || !(variantForm.discount_percent > 0)" />
        <p class="text-xs text-stone-500">(فقط یک نسخه از هر محصول می‌تواند انتخاب شود.)</p>
      </div>

      <v-text-field
        v-model.number="variantForm.stock_quantity"
        label="موجودی انبار"
        type="number"
        dir="ltr"
        density="comfortable"
        variant="outlined"
        hide-details="auto"
        required
        :rules="[(v) => v >= 0 || 'موجودی نمی‌تواند منفی باشد']" />

      <div class="flex flex-wrap items-center justify-between gap-3 pt-2">
        <div>
          <v-btn v-if="isEditMode" color="success" variant="tonal" height="44" :loading="isSubmitting" @click="handleDuplicate">
            ذخیره به عنوان نسخه جدید
          </v-btn>
        </div>
        <div class="flex flex-wrap items-center gap-2">
          <v-btn v-if="isEditMode" variant="text" height="44" :disabled="isSubmitting" @click="cancelEdit">انصراف</v-btn>
          <v-btn type="submit" color="primary" variant="flat" height="44" class="px-6 font-bold" :loading="isSubmitting">
            {{ isEditMode ? "ذخیره تغییرات" : "افزودن نسخه" }}
          </v-btn>
        </div>
      </div>
    </v-form>

    <UiConfirmDialog
      v-model="deleteDialog"
      title="تأیید حذف نسخه"
      message="آیا از حذف این نسخه مطمئن هستید؟ این عمل قابل بازگشت نیست."
      confirm-label="حذف نسخه"
      cancel-label="انصراف"
      tone="danger"
      :loading="isSubmitting"
      @confirm="confirmDeleteVariant" />
  </div>
  <div v-else class="py-8 text-center text-sm text-stone-500">در حال بارگذاری اطلاعات محصول...</div>
</template>
