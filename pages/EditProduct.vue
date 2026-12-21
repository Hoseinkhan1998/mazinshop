<script setup lang="ts">
import { ref, onMounted, computed } from "vue";
import { useProductStore } from "~/stores/products";
import type { Product } from "~/types/Product";
import AddProductForm from "~/components/AddProductForm.vue";
import VariantManager from "~/components/VariantManager.vue";
import { useToast } from "~/composables/useToast";
import { formatNumber } from "~/utils/format";

definePageMeta({
  middleware: "admin-auth",
});

useHead({
  title: "مدیریت محصولات | مزین شاپ",
});
useSeoMeta({
  robots: "noindex, nofollow",
});

const FALLBACK_IMAGE = "/images/type-default.jpg";

const productStore = useProductStore();
const { trigger: showToast } = useToast();

const loading = ref(true);
const editDialog = ref(false);
const deleteDialog = ref(false);
const deleteLoading = ref(false);
const tab = ref<"details" | "variants">("details");
const failedImages = ref<Set<string>>(new Set());

const editingProductId = ref<number | null>(null);
const editingProduct = computed(() => {
  if (!editingProductId.value) return null;
  return productStore.products.find((p) => p.id === editingProductId.value) || null;
});

const productToDelete = ref<Product | null>(null);

const getCoverImage = (product: Product) => {
  const first = product.image_urls?.[0]?.trim();
  if (!first || failedImages.value.has(first)) return FALLBACK_IMAGE;
  return first;
};

const markImageFailed = (product: Product) => {
  const first = product.image_urls?.[0]?.trim();
  if (!first || first === FALLBACK_IMAGE || failedImages.value.has(first)) return;
  const next = new Set(failedImages.value);
  next.add(first);
  failedImages.value = next;
};

onMounted(async () => {
  try {
    await productStore.fetchProducts();
  } catch (err) {
    console.error("Error loading products:", err);
    showToast("خطا در دریافت فهرست محصولات.", "error");
  } finally {
    loading.value = false;
  }
});

const openEditDialog = (product: Product) => {
  editingProductId.value = product.id;
  tab.value = "details";
  editDialog.value = true;
};

const closeEditDialog = () => {
  editDialog.value = false;
  setTimeout(() => {
    editingProductId.value = null;
    tab.value = "details";
  }, 300);
};

const handleProductUpdate = () => {
  tab.value = "variants";
};

const openDeleteDialog = (product: Product) => {
  productToDelete.value = product;
  deleteDialog.value = true;
};

const confirmDelete = async () => {
  if (!productToDelete.value || deleteLoading.value) return;
  deleteLoading.value = true;
  try {
    await productStore.deleteProduct(productToDelete.value);
    showToast("محصول با موفقیت حذف شد.", "success");
    deleteDialog.value = false;
    productToDelete.value = null;
  } catch (error: any) {
    showToast(error?.message || "خطا در حذف محصول.", "error");
  } finally {
    deleteLoading.value = false;
  }
};
</script>

<template>
  <ClientOnly>
    <div class="page-container py-6 pb-12 sm:py-8">
      <AdminNav />

      <header class="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 class="page-title font-black text-stone-900">مدیریت محصولات</h1>
          <p v-if="!loading" class="mt-1 text-xs text-stone-600 sm:text-sm">
            {{ formatNumber(productStore.products.length) }} محصول در فروشگاه
          </p>
        </div>
      </header>

      <!-- Loading skeletons -->
      <div
        v-if="loading"
        class="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
        aria-busy="true"
        aria-label="در حال بارگذاری محصولات">
        <ProductCardSkeleton v-for="n in 4" :key="n" />
      </div>

      <!-- Empty state -->
      <div v-else-if="productStore.products.length === 0" class="rounded-panel border-[1px] border-dashed border-brand-300 bg-brand-50/60">
        <UiEmptyState
          icon="mdi-package-variant-remove"
          title="هنوز محصولی ثبت نشده است"
          description="از منوی مدیریت (+) در گوشهٔ صفحه می‌توانید اولین محصول را اضافه کنید." />
      </div>

      <!-- Products grid -->
      <div v-else class="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        <article
          v-for="product in productStore.products"
          :key="product.id"
          class="flex h-full flex-col overflow-hidden rounded-card border-[1px] border-brand-200 bg-[#fff] shadow-resting">
          <div class="relative aspect-[4/3] w-full overflow-hidden bg-stone-100">
            <img
              :src="getCoverImage(product)"
              :alt="product.title"
              loading="lazy"
              class="h-full w-full object-cover"
              @error="markImageFailed(product)" />
            <span
              v-if="product.image_urls && product.image_urls.length > 1"
              class="absolute bottom-2 end-2 rounded-full bg-stone-900/75 px-2.5 py-0.5 text-xs font-bold text-[#fff]">
              {{ formatNumber(product.image_urls.length) }} تصویر
            </span>
          </div>

          <div class="flex flex-1 flex-col p-4">
            <h2 class="line-clamp-2 min-h-12 text-sm font-bold leading-6 text-stone-900 sm:text-base">
              {{ product.title }}
            </h2>
            <p class="mt-1.5 text-xs text-stone-600">
              تعداد نسخه‌ها: <strong class="font-bold text-stone-800">{{ formatNumber(product.product_variants.length) }}</strong>
            </p>

            <div class="mt-auto flex items-center justify-end gap-2 pt-4">
              <v-btn color="error" variant="tonal" height="44" @click="openDeleteDialog(product)">
                حذف
              </v-btn>
              <v-btn color="primary" variant="flat" height="44" @click="openEditDialog(product)">
                مدیریت
              </v-btn>
            </div>
          </div>
        </article>
      </div>

      <!-- Edit Product Dialog -->
      <v-dialog v-model="editDialog" max-width="760" persistent scrollable>
        <div class="flex max-h-[90dvh] flex-col overflow-hidden rounded-panel bg-[#fff] shadow-overlay">
          <div class="flex items-center justify-between border-b border-brand-200 px-5 py-3">
            <h2 class="truncate text-base font-bold text-stone-900 sm:text-lg">
              مدیریت: {{ editingProduct?.title || "محصول" }}
            </h2>
            <button
              type="button"
              aria-label="بستن"
              class="flex h-11 w-11 shrink-0 items-center justify-center rounded-control text-stone-500 cursor-pointer hover:bg-brand-50 hover:text-stone-900 focus-visible:outline-2 focus-visible:outline-primary"
              @click="closeEditDialog">
              <v-icon icon="mdi-close" aria-hidden="true" />
            </button>
          </div>

          <v-tabs v-model="tab" bg-color="primary" grow>
            <v-tab value="details" class="min-h-11 font-bold">مشخصات اصلی</v-tab>
            <v-tab value="variants" class="min-h-11 font-bold">نسخه‌ها و قیمت</v-tab>
          </v-tabs>

          <div class="min-h-0 flex-1 overflow-y-auto p-4 sm:p-5">
            <v-window v-model="tab">
              <v-window-item value="details">
                <AddProductForm v-if="editingProduct" :product-to-edit="editingProduct" @submitted="handleProductUpdate" @cancel="closeEditDialog" />
              </v-window-item>
              <v-window-item value="variants">
                <VariantManager v-if="editingProduct" :product-id="editingProduct.id" />
              </v-window-item>
            </v-window>
          </div>

          <div class="flex justify-end border-t border-brand-200 bg-brand-50 px-5 py-3">
            <v-btn color="primary" variant="text" height="44" class="font-bold" @click="closeEditDialog">
              بستن
            </v-btn>
          </div>
        </div>
      </v-dialog>

      <!-- Confirm Delete Product Dialog -->
      <UiConfirmDialog
        v-model="deleteDialog"
        title="تأیید حذف محصول"
        :message="`آیا از حذف محصول «${productToDelete?.title || ''}» مطمئن هستید؟ این عمل تمام نسخه‌های زیرمجموعه آن را نیز حذف می‌کند و قابل بازگشت نیست.`"
        confirm-label="حذف محصول"
        cancel-label="انصراف"
        tone="danger"
        :loading="deleteLoading"
        @confirm="confirmDelete" />
    </div>
  </ClientOnly>
</template>
