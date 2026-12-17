<script setup lang="ts">
// Composition only: shell pieces live in components/layout, components/admin and components/dev.
import { ref, computed, onMounted } from "vue";
import { useRoute } from "vue-router";
import { useCartStore } from "~/stores/cart";
import { useTypesStore } from "~/stores/types";
import { useProductStore } from "~/stores/products";
import { useGlobalLoading } from "~/composables/useGlobalLoading";

const route = useRoute();
const cartStore = useCartStore();
const typesStore = useTypesStore();
const productStore = useProductStore();

const showHeader = computed(() => route.path !== "/login" && route.path !== "/information");
const showFooter = computed(() => route.path !== "/login");

const mounted = ref(false);
const { isGlobalLoading: globalLoadingState } = useGlobalLoading();
// pages flip this state during SSR setup, after the layout was already rendered; gate it until mounted so hydration matches the server HTML
const isGlobalLoading = computed(() => mounted.value && globalLoadingState.value);

const categoryStatus = ref<"loading" | "ready" | "error">("loading");

async function loadCategories() {
  categoryStatus.value = "loading";
  try {
    if (!typesStore.types.length && typesStore.typesLastFetchedAt === null) await typesStore.fetchTypes();
    if (!productStore.products.length && productStore.productsLastFetchedAt === null) await productStore.fetchProducts();
    categoryStatus.value = typesStore.typesLastFetchedAt !== null || typesStore.types.length ? "ready" : "error";
  } catch {
    categoryStatus.value = "error";
  }
}

onMounted(() => {
  mounted.value = true;
  cartStore.initializeCart();
  void loadCategories();
});
</script>

<template>
  <div class="relative min-h-screen flex flex-col overflow-x-clip">
    <LayoutHeader v-if="showHeader" :category-status="categoryStatus" @retry-categories="loadCategories" />

    <main class="flex-1 flex flex-col">
      <div v-if="isGlobalLoading" class="w-full h-[90vh] !pb-24 flex items-center justify-center bg-white">
        <AppLoader />
      </div>

      <div v-show="!isGlobalLoading" :class="{ 'mx-auto px-6 py-8 w-full': showHeader && route.path !== '/' && !route.meta.ownContainer, 'py-8 w-full': route.meta.ownContainer }">
        <slot />
      </div>
    </main>

    <LayoutToasts />

    <LayoutFooter v-if="showFooter" />

    <ClientOnly>
      <AdminActions />
      <DevSwitcher />
    </ClientOnly>
  </div>
</template>
