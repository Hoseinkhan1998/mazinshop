<script setup lang="ts">
// Admin floating menu and its dialogs. Render inside <ClientOnly>.
import { ref, computed } from "vue";
import type { Product } from "~/types/Product";
import AddProductForm from "~/components/AddProductForm.vue";
import TypeManager from "~/components/TypeManager.vue";
import AttributeManager from "~/components/AttributeManager.vue";
import VariantManager from "~/components/VariantManager.vue";
import { useAuthStore } from "~/stores/auth";

const authStore = useAuthStore();
const isAdmin = computed(() => authStore.isAdmin);

const productDialog = ref(false);
const typesDialog = ref(false);
const attributesDialog = ref(false);
const tab = ref<"details" | "variants">("details");

const productForVariantManagement = ref<Product | null>(null);
const productToEdit = ref<Product | null>(null);

const openProductDialog = () => {
  productToEdit.value = null;
  productForVariantManagement.value = null;
  tab.value = "details";
  productDialog.value = true;
};

const handleProductSubmitted = (product: Product) => {
  productForVariantManagement.value = product;
  tab.value = "variants";
};

const closeProductDialog = () => {
  productDialog.value = false;
  setTimeout(() => {
    productToEdit.value = null;
    productForVariantManagement.value = null;
    tab.value = "details";
  }, 300);
};
</script>

<template>
  <v-menu v-if="isAdmin" location="top">
    <template #activator="{ props }">
      <v-btn
        v-bind="props"
        icon="mdi-plus"
        size="large"
        color="primary"
        position="fixed"
        location="bottom left"
        aria-label="منوی مدیریت"
        class="ma-4 z-(--z-fab) shadow-overlay" />
    </template>

    <v-list class="rounded-card border-[1px] border-brand-200 shadow-overlay" min-width="210">
      <v-list-subheader class="text-xs font-bold text-stone-500">عملیات سریع</v-list-subheader>
      <v-list-item prepend-icon="mdi-plus-box-outline" class="min-h-11" @click="openProductDialog">
        <v-list-item-title class="text-sm font-bold">افزودن محصول</v-list-item-title>
      </v-list-item>
      <v-list-item prepend-icon="mdi-shape-outline" class="min-h-11" @click="typesDialog = true">
        <v-list-item-title class="text-sm font-bold">مدیریت انواع</v-list-item-title>
      </v-list-item>
      <v-list-item prepend-icon="mdi-tune-variant" class="min-h-11" @click="attributesDialog = true">
        <v-list-item-title class="text-sm font-bold">مدیریت ویژگی‌ها</v-list-item-title>
      </v-list-item>

      <v-divider class="my-1" />

      <v-list-subheader class="text-xs font-bold text-stone-500">صفحات مدیریت</v-list-subheader>
      <v-list-item to="/editproduct" prepend-icon="mdi-package-variant-closed" class="min-h-11">
        <v-list-item-title class="text-sm font-bold">مدیریت محصولات</v-list-item-title>
      </v-list-item>
      <v-list-item to="/admin/comments" prepend-icon="mdi-message-text-outline" class="min-h-11">
        <v-list-item-title class="text-sm font-bold">مدیریت نظرات</v-list-item-title>
      </v-list-item>
      <v-list-item to="/admin/articles/create" prepend-icon="mdi-file-document-plus-outline" class="min-h-11">
        <v-list-item-title class="text-sm font-bold">افزودن مقاله</v-list-item-title>
      </v-list-item>
    </v-list>
  </v-menu>

  <!-- Product Creation Dialog -->
  <v-dialog v-model="productDialog" max-width="760" persistent scrollable>
    <div class="flex max-h-[90dvh] flex-col overflow-hidden rounded-panel bg-[#fff] shadow-overlay">
      <div class="flex items-center justify-between border-b border-brand-200 px-5 py-3">
        <h2 class="text-base font-bold text-stone-900 sm:text-lg">افزودن محصول جدید</h2>
        <button
          type="button"
          aria-label="بستن"
          class="flex h-11 w-11 items-center justify-center rounded-control text-stone-500 cursor-pointer hover:bg-brand-50 hover:text-stone-900 focus-visible:outline-2 focus-visible:outline-primary"
          @click="closeProductDialog">
          <v-icon icon="mdi-close" aria-hidden="true" />
        </button>
      </div>

      <v-tabs v-model="tab" bg-color="primary" grow>
        <v-tab value="details" class="min-h-11 font-bold">۱. مشخصات اصلی</v-tab>
        <v-tab value="variants" :disabled="!productForVariantManagement" class="min-h-11 font-bold">۲. نسخه‌ها و قیمت</v-tab>
      </v-tabs>

      <div class="min-h-0 flex-1 overflow-y-auto p-4 sm:p-5">
        <v-window v-model="tab">
          <v-window-item value="details">
            <AddProductForm :product-to-edit="productToEdit" @submitted="handleProductSubmitted" @cancel="closeProductDialog" />
          </v-window-item>
          <v-window-item value="variants">
            <VariantManager v-if="productForVariantManagement" :product-id="productForVariantManagement.id" />
            <p v-else class="py-8 text-center text-sm text-stone-500">ابتدا مشخصات اصلی محصول را در تب قبل ذخیره کنید.</p>
          </v-window-item>
        </v-window>
      </div>

      <div class="flex justify-end border-t border-brand-200 bg-brand-50 px-5 py-3">
        <v-btn color="primary" variant="text" height="44" class="font-bold" @click="closeProductDialog">
          {{ productForVariantManagement ? "پایان و بستن" : "انصراف" }}
        </v-btn>
      </div>
    </div>
  </v-dialog>

  <!-- Types Manager Dialog -->
  <UiResponsiveDialog v-model="typesDialog" title="مدیریت انواع محصول" :max-width="820">
    <TypeManager />
    <template #actions>
      <v-btn color="primary" variant="text" height="44" @click="typesDialog = false">بستن</v-btn>
    </template>
  </UiResponsiveDialog>

  <!-- Attributes Manager Dialog -->
  <UiResponsiveDialog v-model="attributesDialog" title="مدیریت ویژگی‌ها" :max-width="560">
    <AttributeManager />
    <template #actions>
      <v-btn color="primary" variant="text" height="44" @click="attributesDialog = false">بستن</v-btn>
    </template>
  </UiResponsiveDialog>
</template>
