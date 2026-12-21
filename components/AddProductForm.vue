<script setup lang="ts">
import { ref, computed, watchEffect, onMounted, nextTick } from "vue";
import { useProductStore } from "~/stores/products";
import { useTypesStore } from "~/stores/types";
import type { Product, NewProduct } from "~/types/Product";
import { useToast } from "~/composables/useToast";

const { trigger: showToast } = useToast();

const props = defineProps<{ productToEdit?: Product | null }>();
const emit = defineEmits(["submitted", "cancel"]);

const productStore = useProductStore();
const typesStore = useTypesStore();

const isSubmitting = ref(false);
const isEditMode = computed(() => !!props.productToEdit);

const newFiles = ref<File[]>([]);
const existingImageUrls = ref<string[]>([]);
const previewUrls = ref<{ url: string; isNew: boolean; file?: File }[]>([]);

const form = ref<{ title: string; description: string; type_id: number | null }>({
  title: "",
  description: "",
  type_id: null,
});

const fileInput = ref<HTMLInputElement | null>(null);
const cropQueue = ref<File[]>([]);
const activeCropFile = ref<File | null>(null);
const cropDialogOpen = ref(false);

function openNextCrop() {
  const next = cropQueue.value.shift() || null;
  if (!next) {
    activeCropFile.value = null;
    cropDialogOpen.value = false;
    return;
  }
  activeCropFile.value = next;
  void nextTick(() => {
    cropDialogOpen.value = true;
  });
}

function onProductImageCropped(croppedFile: File) {
  newFiles.value.push(croppedFile);
  previewUrls.value.push({
    url: URL.createObjectURL(croppedFile),
    isNew: true,
    file: croppedFile,
  });
  openNextCrop();
}

function onProductCropCancel() {
  openNextCrop();
}

onMounted(() => {
  if (typesStore.types.length === 0) {
    typesStore.fetchTypes();
  }
});

watchEffect(() => {
  if (isEditMode.value && props.productToEdit) {
    form.value.title = props.productToEdit.title;
    form.value.description = props.productToEdit.description;
    form.value.type_id = props.productToEdit.type_id;
    existingImageUrls.value = [...props.productToEdit.image_urls];
    previewUrls.value = props.productToEdit.image_urls.map((url) => ({ url, isNew: false }));
  }
});

const handleFileChange = (event: Event) => {
  const target = event.target as HTMLInputElement;
  const files = Array.from(target.files || []);
  if (!files.length) return;
  if (previewUrls.value.length + cropQueue.value.length + files.length > 8) {
    showToast("شما حداکثر می‌توانید ۸ تصویر انتخاب کنید.", "error");
    if (fileInput.value) fileInput.value.value = "";
    return;
  }
  for (const file of files) {
    cropQueue.value.push(file);
  }
  if (!cropDialogOpen.value) {
    openNextCrop();
  }
  if (fileInput.value) fileInput.value.value = "";
};

const removeImage = (index: number) => {
  const imageToRemove = previewUrls.value[index];
  if (imageToRemove.isNew) {
    newFiles.value = newFiles.value.filter((f) => f !== imageToRemove.file);
  } else {
    existingImageUrls.value = existingImageUrls.value.filter((url) => url !== imageToRemove.url);
  }
  previewUrls.value.splice(index, 1);
};

// components/AddProductForm.vue -> <script setup>

const handleSubmit = async () => {
  // --- Validation ---
  if (!form.value.title.trim()) {
    showToast("لطفاً عنوان محصول را وارد کنید.", "error");
    return;
  }
  if (!form.value.type_id) {
    showToast("انتخاب نوع محصول الزامی است.", "error");
    return;
  }
  // تغییر اصلی اینجاست: چک می‌کنیم که آرایه پیش‌نمایش خالی نباشد
  if (previewUrls.value.length === 0) {
    showToast("انتخاب حداقل یک تصویر برای محصول الزامی است.", "error");
    return;
  }
  // -----------------

  isSubmitting.value = true;
  try {
    const dataToSend = {
      title: form.value.title,
      description: form.value.description,
      type_id: form.value.type_id,
    };

    if (isEditMode.value && props.productToEdit) {
      const updatedProduct = await productStore.updateProduct(props.productToEdit, dataToSend, newFiles.value, existingImageUrls.value);
      showToast("مشخصات اصلی محصول ویرایش شد!", "success");
      emit("submitted", updatedProduct);
    } else {
      const newProduct = await productStore.addProduct(dataToSend, newFiles.value);
      showToast("محصول پایه با موفقیت اضافه شد!", "success");
      emit("submitted", newProduct);
    }
  } catch (error) {
    showToast("عملیات با خطا مواجه شد.", "error");
    console.error(error);
  } finally {
    isSubmitting.value = false;
  }
};
</script>

<template>
  <div class="rounded-card border-[1px] border-dashed border-brand-300 bg-brand-50/40 p-4 sm:p-5">
    <h2 class="mb-5 text-center text-lg font-bold text-stone-900 sm:text-xl">
      {{ isEditMode ? "ویرایش مشخصات اصلی" : "افزودن محصول جدید" }}
    </h2>

    <form class="flex flex-col gap-4" @submit.prevent="handleSubmit">
      <div>
        <label class="mb-2 block text-xs font-bold text-stone-700 sm:text-sm">تصاویر محصول (حداکثر ۸ تصویر، هر کدام تا ۳۰۰ کیلوبایت)</label>
        <div class="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6">
          <button
            v-if="previewUrls.length < 8"
            type="button"
            aria-label="افزودن تصویر محصول"
            class="flex aspect-square w-full items-center justify-center rounded-input border-[2px] border-dashed border-brand-300 bg-[#fff] text-primary cursor-pointer transition-colors hover:border-primary hover:bg-brand-100 focus-visible:outline-2 focus-visible:outline-primary motion-reduce:transition-none"
            @click="fileInput?.click()">
            <v-icon icon="mdi-image-plus" size="28" aria-hidden="true" />
          </button>

          <div v-for="(image, index) in previewUrls" :key="index" class="relative aspect-square overflow-hidden rounded-input border-[1px] border-brand-200 bg-[#fff]">
            <img :src="image.url" :alt="`تصویر ${index + 1}`" class="h-full w-full object-cover" />
            <button
              type="button"
              aria-label="حذف تصویر"
              class="absolute top-0.5 end-0.5 flex h-11 w-11 items-center justify-center rounded-full bg-stone-900/75 text-[#fff] cursor-pointer hover:bg-error focus-visible:outline-2 focus-visible:outline-[#fff]"
              @click="removeImage(index)">
              <v-icon icon="mdi-close" size="18" aria-hidden="true" />
            </button>
          </div>
        </div>
        <input ref="fileInput" type="file" class="sr-only" accept="image/*" multiple @change="handleFileChange" />
      </div>

      <v-select
        v-model="form.type_id"
        :items="typesStore.types"
        item-title="typename"
        item-value="id"
        density="comfortable"
        label="نوع محصول"
        variant="outlined"
        :rules="[(v) => !!v || 'انتخاب نوع الزامی است']"
        required
        :disabled="isEditMode && Boolean(productToEdit && productToEdit.product_variants.length > 0)"
        hint="برای تغییر نوع، ابتدا باید تمام نسخه‌های محصول را حذف کنید."
        :persistent-hint="isEditMode && Boolean(productToEdit && productToEdit.product_variants.length > 0)"
        hide-details="auto" />

      <v-text-field
        v-model="form.title"
        density="comfortable"
        label="عنوان محصول"
        variant="outlined"
        :rules="[(v) => !!v || 'عنوان الزامی است']"
        required
        hide-details="auto" />

      <v-textarea
        v-model="form.description"
        density="comfortable"
        rows="4"
        label="توضیحات"
        variant="outlined"
        hide-details="auto" />

      <div class="flex flex-wrap justify-end gap-2 pt-2">
        <v-btn type="button" variant="text" height="44" :disabled="isSubmitting" @click="emit('cancel')">انصراف</v-btn>
        <v-btn type="submit" color="primary" variant="flat" height="44" class="px-6 font-bold" :loading="isSubmitting" :disabled="isSubmitting">
          {{ isEditMode ? "ذخیره تغییرات" : "ادامه (افزودن نسخه‌ها)" }}
        </v-btn>
      </div>
    </form>

    <AdminImageCropperDialog
      v-model="cropDialogOpen"
      :file="activeCropFile"
      preset="product"
      @cropped="onProductImageCropped"
      @cancel="onProductCropCancel" />
  </div>
</template>
