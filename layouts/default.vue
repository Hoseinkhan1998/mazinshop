<script setup lang="ts">
// Composition only: shell pieces live in components/layout, components/admin and components/dev.
import { ref, computed, onMounted, onBeforeUnmount } from "vue";
import { useRoute } from "vue-router";
import { useCartStore } from "~/stores/cart";
import { useTypesStore } from "~/stores/types";
import { useProductStore } from "~/stores/products";
import { useGlobalLoading } from "~/composables/useGlobalLoading";
import { scheduleIdle, useRequestQueue } from "~/composables/useRequestQueue";
import { isAbortError, type RequestQueueHandle } from "~/utils/requestQueue";

const route = useRoute();
const cartStore = useCartStore();
const typesStore = useTypesStore();
const productStore = useProductStore();
const requestQueue = useRequestQueue();

const showHeader = computed(() => route.path !== "/login" && route.path !== "/information");
const showFooter = computed(() => route.path !== "/login");
const showMobileBottomNav = computed(() => {
  const p = route.path;
  if (p === "/login" || p === "/shoppingcard" || p === "/userInfo" || p === "/checkout/payment") return false;
  if (p.startsWith("/products/") && p !== "/products") return false;
  return true;
});

const mounted = ref(false);
const { isGlobalLoading: globalLoadingState } = useGlobalLoading();
// pages flip this state during SSR setup, after the layout was already rendered; gate it until mounted so hydration matches the server HTML
const isGlobalLoading = computed(() => mounted.value && globalLoadingState.value);

const categoryStatus = ref<"loading" | "ready" | "error">("loading");
let categoriesHandle: RequestQueueHandle<void> | null = null;
let productsPrefetchHandle: RequestQueueHandle<void> | null = null;
let cancelIdlePrefetch: (() => void) | null = null;

async function loadCategories() {
  categoryStatus.value = "loading";
  try {
    if (!typesStore.types.length && typesStore.typesLastFetchedAt === null) {
      categoriesHandle?.cancel();
      const handle = requestQueue.enqueue({
        id: "global:types",
        priority: 1,
        scope: "global",
        run: () => typesStore.fetchTypes(),
      });
      categoriesHandle = handle;
      await handle.promise;
    }
    categoryStatus.value = typesStore.typesLastFetchedAt !== null || typesStore.types.length ? "ready" : "error";
  } catch (err) {
    if (!isAbortError(err)) {
      categoryStatus.value = "error";
    }
  }
}

function scheduleProductsPrefetch() {
  cancelIdlePrefetch?.();
  cancelIdlePrefetch = scheduleIdle(() => {
    if (!productStore.products.length && productStore.productsLastFetchedAt === null) {
      productsPrefetchHandle?.cancel();
      const handle = requestQueue.enqueue({
        id: "global:products-prefetch",
        priority: 3,
        scope: "global",
        run: () => productStore.fetchProducts(),
      });
      productsPrefetchHandle = handle;
      handle.promise.catch((err) => {
        if (!isAbortError(err)) {
          console.warn("Deferred products prefetch failed:", err);
        }
      });
    }
  }, 1500);
}

onMounted(() => {
  mounted.value = true;
  cartStore.initializeCart();
  void loadCategories();
  scheduleProductsPrefetch();
});

onBeforeUnmount(() => {
  cancelIdlePrefetch?.();
  cancelIdlePrefetch = null;
  categoriesHandle?.cancel();
  productsPrefetchHandle?.cancel();
});
</script>

<template>
  <div class="relative min-h-screen flex flex-col overflow-x-clip" :class="{ 'pb-16 md:pb-0': showMobileBottomNav }">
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

    <LayoutMobileBottomNav v-if="showMobileBottomNav" />

    <ClientOnly>
      <LayoutScrollProgress />
      <AdminActions />
      <DevSwitcher />
    </ClientOnly>
  </div>
</template>
