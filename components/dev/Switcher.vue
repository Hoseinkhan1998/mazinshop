<script setup lang="ts">
// DEV ONLY: quick identity switcher (rendered only when public.devLoginEnabled). Render inside <ClientOnly>.
import { ref, computed } from "vue";
import { useRoute } from "vue-router";
import { useAuthStore } from "~/stores/auth";
import { useDevLogin } from "~/composables/useDevLogin";
import { useToast } from "~/composables/useToast";

const route = useRoute();
const authStore = useAuthStore();
const { trigger: showToast } = useToast();
const { enabled: devLoginEnabled, loginAs: devLoginAs } = useDevLogin();

const isLoggedIn = computed(() => authStore.isLoggedIn);
const devSwitching = ref(false);
const devIdentity = computed(() => (!authStore.isLoggedIn ? "مهمان" : authStore.isAdmin ? "ادمین تست" : "کاربر تست"));

const switchDev = async (role: "admin" | "user" | "guest") => {
  devSwitching.value = true;
  try {
    if (role === "guest") await authStore.signOut();
    else await devLoginAs(role);
  } catch (e: any) {
    showToast(e?.data?.statusMessage || e?.message || "تغییر هویت با خطا مواجه شد.", "error");
  } finally {
    devSwitching.value = false;
  }
};
</script>

<template>
  <div v-if="devLoginEnabled" class="fixed right-4 z-[60]" :class="route.path === '/shoppingcard' ? 'bottom-24 lg:bottom-4' : 'bottom-4'" data-testid="dev-switcher">
    <v-menu location="top">
      <template v-slot:activator="{ props }">
        <v-btn v-bind="props" :loading="devSwitching" size="small" rounded="lg" color="amber-darken-2" variant="flat" prepend-icon="mdi-account-switch">
          {{ devIdentity }} · فقط توسعه
        </v-btn>
      </template>
      <v-list density="compact">
        <v-list-item @click="switchDev('admin')"><v-list-item-title>ورود به‌عنوان ادمین</v-list-item-title></v-list-item>
        <v-list-item @click="switchDev('user')"><v-list-item-title>ورود به‌عنوان کاربر عادی</v-list-item-title></v-list-item>
        <v-list-item v-if="isLoggedIn" @click="switchDev('guest')"><v-list-item-title>خروج (مهمان)</v-list-item-title></v-list-item>
      </v-list>
    </v-menu>
  </div>
</template>
