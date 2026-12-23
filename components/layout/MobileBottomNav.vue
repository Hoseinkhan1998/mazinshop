<script setup lang="ts">
import { computed } from "vue";
import { useRoute } from "vue-router";
import { useCartStore } from "~/stores/cart";
import { useAuthStore } from "~/stores/auth";
import { formatNumber } from "~/utils/format";

const route = useRoute();
const cartStore = useCartStore();
const authStore = useAuthStore();

const accountTo = computed(() => (authStore.isLoggedIn ? "/information" : "/login"));

const items = computed(() => [
  {
    key: "home",
    label: "خانه",
    to: "/",
    icon: "mdi-home-outline",
    activeIcon: "mdi-home",
    active: route.path === "/",
    badge: 0,
  },
  {
    key: "products",
    label: "محصولات",
    to: "/products",
    icon: "mdi-storefront-outline",
    activeIcon: "mdi-storefront",
    active: route.path === "/products",
    badge: 0,
  },
  {
    key: "cart",
    label: "سبد خرید",
    to: "/shoppingcard",
    icon: "mdi-cart-outline",
    activeIcon: "mdi-cart",
    active: route.path === "/shoppingcard",
    badge: cartStore.totalItems,
  },
  {
    key: "account",
    label: "حساب من",
    to: accountTo.value,
    icon: "mdi-account-outline",
    activeIcon: "mdi-account",
    active: route.path === "/information" || route.path === "/login",
    badge: 0,
  },
]);
</script>

<template>
  <nav
    aria-label="ناوبری پایین موبایل"
    class="mobile-bottom-nav fixed inset-x-0 bottom-0 z-(--z-bottom-bar) border-t border-brand-200/90 bg-[#fff]/95 backdrop-blur-md md:hidden">
    <div class="mx-auto flex max-w-lg items-stretch justify-around px-1">
      <NuxtLink
        v-for="item in items"
        :key="item.key"
        :to="item.to"
        :aria-current="item.active ? 'page' : undefined"
        class="relative flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 px-1 py-1.5 text-xs transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary"
        :class="item.active ? 'font-bold text-primary' : 'font-medium text-stone-600 hover:text-brand-800'">
        <span
          v-if="item.active"
          aria-hidden="true"
          class="absolute top-0 h-0.5 w-8 rounded-full bg-primary"></span>

        <span class="relative inline-flex items-center justify-center">
          <v-icon :icon="item.active ? item.activeIcon : item.icon" size="22" aria-hidden="true" />
          <span
            v-if="item.badge > 0"
            class="absolute -top-1.5 -end-2.5 flex min-w-4.5 items-center justify-center rounded-full bg-primary px-1 text-xs font-bold leading-4 text-[#fff] tabular-nums">
            {{ formatNumber(item.badge) }}
          </span>
        </span>

        <span class="leading-4">{{ item.label }}</span>
      </NuxtLink>
    </div>
  </nav>
</template>

<style scoped>
.mobile-bottom-nav {
  padding-bottom: env(safe-area-inset-bottom);
}
</style>
