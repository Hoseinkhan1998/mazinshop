// DEV ONLY helper: instant login as the fixed admin / user test accounts.
import { useAuthStore } from "~/stores/auth";
import { useCartStore } from "~/stores/cart";

export type DevRole = "admin" | "user";

export const useDevLogin = () => {
  const config = useRuntimeConfig();
  const enabled = computed(() => config.public.devLoginEnabled === true);

  const loginAs = async (role: DevRole) => {
    if (!enabled.value) throw new Error("ورود تستی فعال نیست.");
    const { $supabase } = useNuxtApp();
    const authStore = useAuthStore();
    const cartStore = useCartStore();

    const resp = await $fetch<{ tokens?: { access_token: string; refresh_token: string } }>("/api/auth/dev-login", {
      method: "POST",
      body: { role },
    });
    if (!resp?.tokens) throw new Error("ورود تستی با خطا مواجه شد.");

    // keep the guest cart so it can be merged into the account cart
    await $supabase.auth.setSession({ access_token: resp.tokens.access_token, refresh_token: resp.tokens.refresh_token });
    await authStore.fetchUser();
    await cartStore.syncOnLogin();
  };

  return { enabled, loginAs };
};
