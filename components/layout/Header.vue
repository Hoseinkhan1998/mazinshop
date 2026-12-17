<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useId } from "vue";
import HeaderSearch from "~/components/HeaderSearch.vue";
import { useAuthStore } from "~/stores/auth";
import { useCartStore } from "~/stores/cart";
import { useDevLogin } from "~/composables/useDevLogin";
import { useVisibleTypes } from "~/composables/useVisibleTypes";
import { formatNumber } from "~/utils/format";

defineProps<{ categoryStatus: "loading" | "ready" | "error" }>();
defineEmits<{ retryCategories: [] }>();
const auth = useAuthStore();
const cart = useCartStore();
const router = useRouter();
const visibleTypes = useVisibleTypes();
const { enabled: devLoginEnabled } = useDevLogin();
const mounted = ref(false);
const signedIn = computed(() => mounted.value && auth.isLoggedIn);
const cartCount = computed(() => mounted.value ? cart.items.length : 0);
const displayName = computed(() => auth.profile?.full_name || "حساب کاربری");
const layer = ref<"navigation" | "account" | "search" | null>(null);
const header = ref<HTMLElement>();
const menuButton = ref<HTMLButtonElement>();
const accountButton = ref<HTMLButtonElement>();
const accountArea = ref<HTMLElement>();
const cartLink = ref<{ $el: HTMLElement }>();
const logout = ref(false);
const signingOut = ref(false);
const logoutError = ref(false);
const navId = useId();
const titleId = useId();
const accountId = useId();
let observer: ResizeObserver | undefined;
let breakpoint: MediaQueryList | undefined;
let removeNavigationHook: (() => void) | undefined;

const accountLinks = computed(() => [
  { to: "/information", label: "حساب کاربری" },
  { to: "/articles", label: "مقاله‌ها" },
  ...(auth.isAdmin ? [
    { to: "/editproduct", label: "ویرایش فروشگاه" },
    { to: "/admin/comments", label: "مدیریت نظرها" },
    { to: "/admin/articles/create", label: "افزودن مقاله" },
  ] : []),
]);

function dismissDrawer(restoreFocus = true) {
  if (layer.value === "navigation") layer.value = null;
  if (!restoreFocus) return;
  void nextTick(() => {
    if (menuButton.value?.offsetWidth) menuButton.value.focus();
    else cartLink.value?.$el.focus();
  });
}

function openDrawer() {
  layer.value = "navigation";
}

function dismissAccount(event: Event) {
  if (layer.value === "account" && !accountArea.value?.contains(event.target as Node)) layer.value = null;
}

function accountEscape() {
  if (layer.value !== "account") return;
  layer.value = null;
  accountButton.value?.focus();
}

function resetLayers() {
  if (layer.value === "navigation") dismissDrawer();
  layer.value = null;
}

function requestLogout() {
  layer.value = null;
  logoutError.value = false;
  accountButton.value?.focus();
  logout.value = true;
}

async function confirmLogout() {
  if (signingOut.value) return;
  signingOut.value = true;
  logoutError.value = false;
  try {
    await auth.signOut();
    logout.value = false;
  } catch {
    logoutError.value = true;
  } finally {
    signingOut.value = false;
  }
}

function restoreLogoutFocus() {
  const target = accountButton.value ?? cartLink.value?.$el;
  target?.focus();
}

function measureHeader() {
  if (header.value) document.documentElement.style.setProperty("--header-height", header.value.offsetHeight + "px");
}

onMounted(() => {
  // Nuxt's rendered route can catch up after the new header already accepts input.
  removeNavigationHook = router.afterEach((_to, _from, failure) => {
    if (!failure) resetLayers();
  });
  mounted.value = true;
  measureHeader();
  observer = new ResizeObserver(measureHeader);
  if (header.value) observer.observe(header.value);
  breakpoint = window.matchMedia("(min-width: 1024px)");
  breakpoint.addEventListener("change", resetLayers);
  document.addEventListener("pointerdown", dismissAccount);
  document.addEventListener("focusin", dismissAccount);
});
onBeforeUnmount(() => {
  removeNavigationHook?.();
  observer?.disconnect();
  breakpoint?.removeEventListener("change", resetLayers);
  dismissDrawer(false);
  document.documentElement.style.removeProperty("--header-height");
  document.removeEventListener("pointerdown", dismissAccount);
  document.removeEventListener("focusin", dismissAccount);
});
</script>

<template>
  <header ref="header" class="sticky top-0 z-(--z-header) shrink-0 border-b border-brand-200 bg-brand-50 text-brand-900">
    <div class="page-container grid grid-cols-[auto_1fr_auto] items-center gap-x-2 gap-y-2 py-2 lg:gap-x-6">
      <button ref="menuButton" type="button" class="header-button mobile-menu" aria-label="باز کردن منوی فروشگاه" aria-haspopup="dialog" :aria-controls="layer === 'navigation' ? navId : undefined" :aria-expanded="layer === 'navigation'" :disabled="!mounted" @click="openDrawer">
        <v-icon icon="mdi-menu" aria-hidden="true" />
      </button>
      <NuxtLink to="/" aria-label="صفحهٔ اصلی مزین‌شاپ" class="header-button w-fit justify-self-center lg:col-start-1 lg:justify-self-start">
        <img src="/images/logo.png" class="h-11 w-20 object-contain" alt="" />
      </NuxtLink>
      <div class="col-start-3 row-start-1 flex min-w-0 items-center gap-1 justify-self-end">
        <div v-if="signedIn" ref="accountArea" class="relative" @keydown.esc="accountEscape">
          <button ref="accountButton" type="button" class="header-button gap-2 lg:px-2" aria-label="گزینه‌های حساب کاربری" :aria-expanded="layer === 'account'" :aria-controls="layer === 'account' ? accountId : undefined" @click="layer = layer === 'account' ? null : 'account'">
            <v-icon :icon="auth.isAdmin ? 'mdi-shield-account-outline' : 'mdi-account-circle-outline'" aria-hidden="true" />
            <span class="hidden max-w-36 truncate text-sm lg:block">{{ displayName }}</span>
          </button>
          <div v-if="layer === 'account'" :id="accountId" class="absolute end-0 top-full z-20 mt-2 w-52 max-w-[75vw] rounded-card border border-brand-200 bg-white p-2 text-sm shadow-overlay">
            <p class="break-words px-3 py-2 font-bold">{{ displayName }}<span v-if="auth.isAdmin"> · مدیر</span></p>
            <NuxtLink v-for="link in accountLinks" :key="link.to" :to="link.to" class="account-action" @click="layer = null">{{ link.label }}</NuxtLink>
            <button type="button" class="account-action w-full text-error" @click="requestLogout">خروج از حساب</button>
          </div>
        </div>
        <NuxtLink v-else-if="mounted && devLoginEnabled" to="/login" class="header-button" aria-label="ورود آزمایشی">
          <v-icon icon="mdi-login" aria-hidden="true" />
        </NuxtLink>
        <NuxtLink ref="cartLink" to="/shoppingcard" class="header-button relative" :aria-label="cartCount ? 'سبد خرید، ' + formatNumber(cartCount) + ' قلم' : 'سبد خرید'">
          <v-icon icon="mdi-cart-outline" aria-hidden="true" />
          <span v-if="cartCount" aria-hidden="true" class="absolute end-0 top-0 rounded-full bg-primary px-1 text-xs leading-5 text-white">{{ cartCount > 99 ? "۹۹+" : formatNumber(cartCount) }}</span>
        </NuxtLink>
      </div>
      <HeaderSearch class="col-span-3 lg:col-span-1 lg:col-start-2 lg:row-start-1" :open="layer === 'search'" @update:open="layer = $event ? 'search' : layer === 'search' ? null : layer" />
      <nav aria-label="ناوبری فروشگاه" tabindex="0" class="col-span-3 hidden overflow-x-auto overscroll-x-contain rounded-control border-t border-brand-200 focus-visible:outline-2 focus-visible:outline-primary lg:block">
        <LayoutNavLinks :categories="visibleTypes" :status="categoryStatus" @retry="$emit('retryCategories')" />
      </nav>
    </div>

    <ClientOnly>
      <v-dialog
        :model-value="layer === 'navigation'"
        content-class="store-drawer"
        :transition="false"
        :aria-labelledby="titleId"
        @update:model-value="!$event && dismissDrawer()">
        <section :id="navId" dir="rtl" class="h-full overflow-y-auto overscroll-contain border-e border-brand-200 bg-brand-50 p-4 text-brand-900 shadow-overlay">
          <div class="flex items-center justify-between gap-2 border-b border-brand-200 pb-2">
            <h2 :id="titleId" class="text-lg font-bold">منوی فروشگاه</h2>
            <button type="button" class="header-button" aria-label="بستن منوی فروشگاه" @click="dismissDrawer()">
              <v-icon icon="mdi-close" aria-hidden="true" />
            </button>
          </div>
          <nav aria-label="دسته‌ها و پیوندهای فروشگاه" class="pt-2" @click="($event.target as HTMLElement).closest('a') && dismissDrawer()">
            <LayoutNavLinks :categories="visibleTypes" :status="categoryStatus" vertical @retry="$emit('retryCategories')" />
          </nav>
        </section>
      </v-dialog>
    </ClientOnly>

    <ClientOnly>
      <UiConfirmDialog
        v-model="logout"
        title="تأیید خروج"
        :message="logoutError ? 'خروج انجام نشد. دوباره تلاش کنید یا انصراف دهید.' : 'آیا می‌خواهید از حساب کاربری خود خارج شوید؟'"
        confirm-label="خروج"
        tone="danger"
        :loading="signingOut"
        @after-leave="restoreLogoutFocus"
        @confirm="confirmLogout" />
    </ClientOnly>
  </header>
</template>

<style>
.v-dialog > .v-overlay__content.store-drawer {
  position: absolute;
  inset-block: 0;
  right: 0;
  width: min(20rem, 90vw);
  max-width: none;
  max-height: none;
  margin: 0;
}
</style>

<style scoped>
.header-button {
  display: inline-flex;
  min-width: 44px;
  min-height: 44px;
  align-items: center;
  justify-content: center;
  border-radius: var(--radius-control);
}
@media (min-width: 1024px) {
  .mobile-menu {
    display: none;
  }
}
.account-action {
  display: flex;
  min-height: 44px;
  align-items: center;
  border-radius: var(--radius-control);
  padding-inline: 0.75rem;
}
.header-button:hover,
.account-action:hover {
  background: var(--color-brand-100);
}
.header-button:focus-visible,
.account-action:focus-visible {
  outline: 2px solid var(--color-brand-600);
  outline-offset: -2px;
}
</style>
