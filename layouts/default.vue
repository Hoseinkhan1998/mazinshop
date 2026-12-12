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

onMounted(async () => {
  mounted.value = true;
  cartStore.initializeCart();

  if (typesStore.types.length === 0) {
    await typesStore.fetchTypes();
  }
  if (productStore.products.length === 0) {
    await productStore.fetchProducts();
  }
});
</script>

<template>
  <div class="relative min-h-screen flex flex-col overflow-x-clip">
    <LayoutHeader v-if="showHeader" />

    <main class="flex-1 flex flex-col" :class="{ 'pt-(--header-height)': showHeader }">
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
