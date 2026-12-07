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

// بستن و ریست کردن دیالوگ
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
    <template v-slot:activator="{ props }">
      <v-btn v-bind="props" icon="mdi-plus" size="large" color="primary" position="fixed" location="bottom left" class="ma-4 z-30"></v-btn>
    </template>

    <v-list>
      <v-list-item @click="openProductDialog()">
        <v-list-item-title>افزودن محصول</v-list-item-title>
      </v-list-item>
      <v-list-item @click="typesDialog = true">
        <v-list-item-title>مدیریت انواع</v-list-item-title>
      </v-list-item>
      <v-list-item @click="attributesDialog = true">
        <v-list-item-title>مدیریت ویژگی‌ها</v-list-item-title>
      </v-list-item>
    </v-list>
  </v-menu>

  <v-dialog v-model="productDialog" max-width="700px" persistent>
    <v-card class="!rounded-xl">
      <!-- <div @click="closeProductDialog"><v-icon>mdi-close</v-icon></div> -->
      <v-tabs v-model="tab" bg-color="primary" grow>
        <v-tab value="details">۱. مشخصات اصلی</v-tab>
        <v-tab value="variants" :disabled="!productForVariantManagement">۲. نسخه‌ها و قیمت</v-tab>
      </v-tabs>

      <v-card-text>
        <v-window v-model="tab">
          <v-window-item value="details">
            <AddProductForm :product-to-edit="productToEdit" @submitted="handleProductSubmitted" @cancel="closeProductDialog" />
          </v-window-item>

          <v-window-item value="variants">
            <VariantManager v-if="productForVariantManagement" :product-id="productForVariantManagement.id" />
            <div v-else class="text-center pa-4 text-grey">ابتدا مشخصات اصلی محصول را در تب قبل ذخیره کنید.</div>
          </v-window-item>
        </v-window>
      </v-card-text>

      <v-btn color="primary" variant="text" @click="closeProductDialog">
        {{ productForVariantManagement ? "پایان و بستن" : "انصراف" }}
      </v-btn>
    </v-card>
  </v-dialog>

  <v-dialog v-model="typesDialog" max-width="800px">
    <v-card class="!rounded-xl !p-0">
      <v-card-title><span class="text-h5">مدیریت انواع محصول</span></v-card-title>
      <v-card-text><TypeManager /></v-card-text>
      <v-card-actions>
        <v-spacer></v-spacer>
        <v-btn color="primary" variant="text" @click="typesDialog = false">بستن</v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>

  <v-dialog v-model="attributesDialog" max-width="500px">
    <v-card class="!rounded-xl !p-0">
      <v-card-title><span class="text-h5">مدیریت ویژگی‌ها</span></v-card-title>
      <v-card-text><AttributeManager /></v-card-text>
      <v-card-actions>
        <v-spacer></v-spacer>
        <v-btn color="primary" variant="text" @click="attributesDialog = false">بستن</v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>
