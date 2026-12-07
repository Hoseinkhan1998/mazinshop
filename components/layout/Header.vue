<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from "vue";
import HeaderSearch from "~/components/HeaderSearch.vue";
import { useAuthStore } from "~/stores/auth";
import { useCartStore } from "~/stores/cart";
import { useDevLogin } from "~/composables/useDevLogin";
import { useGlobalLoading } from "~/composables/useGlobalLoading";
import { useVisibleTypes } from "~/composables/useVisibleTypes";

const authStore = useAuthStore();
const cartStore = useCartStore();
const { enabled: devLoginEnabled } = useDevLogin();
const visibleTypes = useVisibleTypes();

// auth state is read from the client-only session, so gate it until mounted to keep the first client render identical to the SSR HTML (no hydration mismatch)
const mounted = ref(false);
const isLoggedIn = computed(() => mounted.value && authStore.isLoggedIn);
const isAdmin = computed(() => mounted.value && authStore.isAdmin);
const displayName = computed(() => authStore.profile?.full_name || "کاربر مهمان");
const cartCount = computed(() => cartStore.items.length);

const { isGlobalLoading: globalLoadingState } = useGlobalLoading();
const isGlobalLoading = computed(() => mounted.value && globalLoadingState.value);

const logoutDialog = ref(false);
const confirmLogout = () => {
  authStore.signOut();
  logoutDialog.value = false;
};

// ---------- hide the category row when scrolling down ----------
const showSubHeader = ref(true);
let lastScrollY = 0;

const handleScroll = () => {
  const currentScrollY = window.scrollY;

  // اگر به ابتدای صفحه چسبیده بودیم، حتما نشان بده
  if (currentScrollY <= 10) {
    showSubHeader.value = true;
  }
  // اسکرول به پایین -> مخفی کردن (بی‌قید و شرط)
  else if (currentScrollY > lastScrollY) {
    showSubHeader.value = false;
  }
  // اسکرول به بالا -> نشان دادن (بی‌قید و شرط)
  else if (currentScrollY < lastScrollY) {
    showSubHeader.value = true;
  }

  lastScrollY = currentScrollY;
};

onMounted(() => {
  mounted.value = true;
  window.addEventListener("scroll", handleScroll);
});

onUnmounted(() => {
  window.removeEventListener("scroll", handleScroll);
});
</script>

<template>
  <header class="fixed w-full top-0 z-50 bg-stone-300/80 backdrop-blur-2xl transition-transform duration-300">
    <nav class="container mx-auto px-4 py-3">
      <div class="grid grid-cols-12 items-center">
        <div class="col-span-7 sm:col-span-9 grid grid-cols-12 items-center">
          <NuxtLink to="/" class="text-xl col-span-4 sm:col-span-2 font-bold text-gray-800">
            <img src="/images/logo.png" class="h-14 w-20" alt="" />
          </NuxtLink>
          <div class="ms-2 col-span-8 sm:col-span-6 flex items-center gap-10">
            <HeaderSearch />
          </div>
        </div>
        <!-- name & shoppingcard -->
        <div class="flex items-center gap-2 sm:gap-3 col-span-5 sm:col-span-3 justify-end">
          <ClientOnly v-if="isLoggedIn">
            <div class="relative group/menu">
              <div tabindex="0" role="button" class="flex items-center gap-2 py-1 border-2 border-neutral-400 border-solid rounded-lg px-2 hov mybg">
                <v-icon class="text-white !text-2xl">mdi-account-circle</v-icon>
                <p class="hidden sm:block truncate sm:max-w-40">{{ displayName }}</p>
              </div>
              <ul
                tabindex="0"
                class="absolute top-full start-0 mt-3 w-48 flex flex-col gap-3 p-2 text-sm leading-[1.5] bg-neutral-100 rounded-lg shadow-xl shadow-neutral-200 z-[999] origin-top invisible opacity-[0] scale-95 transition-[opacity,scale,visibility] duration-200 group-focus-within/menu:visible group-focus-within/menu:opacity-100 group-focus-within/menu:scale-100">
                <NuxtLink
                  v-if="isAdmin && $route.path !== '/editproduct'"
                  to="/editproduct"
                  class="cursor-pointer hover:!bg-neutral-200 px-4 py-1 transition-all duration-150 flex items-center gap-1 rounded-lg">
                  <p>ویرایش فروشگاه من</p>
                  <v-icon class="!text-xl text-yellow-500 transform -rotate-30">mdi-crown</v-icon>
                </NuxtLink>
                <NuxtLink
                  v-if="isAdmin && $route.path !== '/admin/comments'"
                  to="/admin/comments"
                  class="cursor-pointer hover:!bg-neutral-200 px-4 py-1 transition-all duration-150 flex items-center gap-1 rounded-lg">
                  <p>مدیریت کامنت‌ها</p>
                  <v-icon class="!text-xl text-yellow-500 transform -rotate-30">mdi-crown</v-icon>
                </NuxtLink>
                <NuxtLink
                  v-if="isAdmin && $route.path !== '/admin/articles/create'"
                  to="/admin/articles/create"
                  class="cursor-pointer hover:!bg-neutral-200 px-4 py-1 transition-all duration-150 flex items-center gap-1 rounded-lg">
                  <p>افزودن مقاله</p>
                  <v-icon class="!text-xl text-yellow-500 transform -rotate-30">mdi-crown</v-icon>
                </NuxtLink>
                <NuxtLink to="/articles" class="cursor-pointer hover:!bg-neutral-200 px-4 py-1 transition-all duration-150 rounded-lg">مقاله ها</NuxtLink>

                <NuxtLink to="/information" class="cursor-pointer hover:!bg-neutral-200 px-4 py-1 transition-all duration-150 rounded-lg">ویرایش پروفایل</NuxtLink>
                <li>
                  <div
                    @click="logoutDialog = true"
                    class="px-4 py-1 bg-red-600 text-white font-semibold hover:bg-red-500 transition-all duration-150 cursor-pointer rounded-md">
                    خروج
                  </div>
                </li>
              </ul>
            </div>
          </ClientOnly>

          <ClientOnly v-if="isAdmin">
            <div class="relative group">
              <v-icon class="!text-3xl text-yellow-500 transform -rotate-30">mdi-crown</v-icon>
              <v-tooltip class="!text-xs" activator="parent" location="bottom"><p class="text-xs">ادمین</p></v-tooltip>
            </div>
          </ClientOnly>
          <!-- سبد خرید: همیشه دیده شود -->
          <NuxtLink v-else to="/shoppingcard" class="cursor-pointer relative" aria-label="سبد خرید">
            <ClientOnly>
              <div v-if="cartCount > 0" class="rounded-full bg-red-500 text-xs flex justify-center items-center text-white absolute -top-2 -right-2 px-1 min-w-[18px] h-[18px]">
                {{ cartCount }}
              </div>
            </ClientOnly>
            <v-icon class="!text-3xl">mdi-cart-variant</v-icon>
          </NuxtLink>

          <!-- ورود/خروج -->
          <ClientOnly>
            <NuxtLink v-if="!isLoggedIn && devLoginEnabled" to="/login">
              <div class="bg-stone-600 !text-white rounded-lg hover:bg-stone-500 transition-all duration-150 px-3 py-2 text-sm sm:text-base whitespace-nowrap">ورود / ثبت نام</div>
            </NuxtLink>
          </ClientOnly>
        </div>
      </div>
      <!-- navigation types -->
      <div
        class="col-span-12 flex items-center gap-5 text-sm transition-all duration-300 ease-in-out overflow-hidden"
        :class="showSubHeader ? 'max-h-20 opacity-100 translate-y-0 mt-2' : 'max-h-0 opacity-0 -translate-y-2 mt-0'">
        <template v-if="visibleTypes.length">
          <NuxtLink
            v-for="type in visibleTypes"
            :key="type.id"
            :to="`/products?type=${type.id}`"
            class="hover-underline-animation right cursor-pointer"
            :class="{
              'border-b-2 border-stone-600': $route.path.startsWith('/products') && $route.query.search === undefined && Number($route.query.type) === type.id,
            }">
            {{ type.typename }}
          </NuxtLink>
        </template>

        <span v-else-if="!isGlobalLoading" class="text-gray-400 text-xs"> بارگذاری دسته‌بندی‌ها... </span>
      </div>
    </nav>

    <ClientOnly>
      <v-dialog v-model="logoutDialog" max-width="400px" persistent>
        <v-card class="!rounded-xl !p-0">
          <v-card-title class="!text-lg font-bold !pt-5 !px-5">
            <v-icon color="warning" class="ml-2">mdi-alert-outline</v-icon>
            تایید خروج
          </v-card-title>
          <v-card-text class="!pt-4 !pb-2 !px-5"> آیا مطمئن هستید که می‌خواهید از حساب کاربری خود خارج شوید؟ </v-card-text>
          <v-card-actions class="!px-5 !pb-4">
            <v-spacer></v-spacer>
            <v-btn class="rounded-lg" variant="text" @click="logoutDialog = false"> انصراف </v-btn>
            <v-btn color="error" class="rounded-lg" variant="flat" @click="confirmLogout"> خروج </v-btn>
          </v-card-actions>
        </v-card>
      </v-dialog>
    </ClientOnly>
  </header>
</template>

<style scoped>
.hover-underline-animation {
  display: inline-block;
  position: relative;
}

.hover-underline-animation::after {
  content: "";
  position: absolute;
  width: 100%;
  transform: scaleX(0);
  height: 2px;
  bottom: 0;
  left: 0;
  background-color: #6d5842d2;
  transition: transform 0.25s ease-out;
}

.hover-underline-animation:hover::after {
  transform: scaleX(1);
}

.hover-underline-animation.right::after {
  transform-origin: bottom left;
}

.hover-underline-animation.right:hover::after {
  transform-origin: bottom right;
}
</style>
