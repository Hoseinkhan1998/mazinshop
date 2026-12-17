import { createPinia, setActivePinia } from "pinia";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { User } from "@supabase/supabase-js";
import { useAuthStore } from "../stores/auth";

const { clearOnLogout, signOut } = vi.hoisted(() => ({
  clearOnLogout: vi.fn(),
  signOut: vi.fn(),
}));

vi.mock("~/stores/cart", () => ({
  useCartStore: () => ({ clearOnLogout }),
}));

describe("account sign-out", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.resetAllMocks();
    vi.stubGlobal("useNuxtApp", () => ({ $supabase: { auth: { signOut } } }));
  });

  afterEach(() => vi.unstubAllGlobals());

  function signedInStore() {
    const auth = useAuthStore();
    auth.user = { id: "fixture-user" } as User;
    auth.profile = { id: "fixture-user", full_name: "Test User", phone_number: null, role: "user" };
    return auth;
  }

  it("preserves the current account and cart after a sign-out error", async () => {
    const auth = signedInStore();
    const error = new Error("Sign-out unavailable");
    signOut.mockResolvedValue({ error });

    await expect(auth.signOut()).rejects.toBe(error);
    expect(auth.isLoggedIn).toBe(true);
    expect(auth.profile?.id).toBe("fixture-user");
    expect(clearOnLogout).not.toHaveBeenCalled();
  });

  it("clears the account and cart after a successful retry", async () => {
    const auth = signedInStore();
    signOut.mockResolvedValueOnce({ error: new Error("Sign-out unavailable") }).mockResolvedValueOnce({ error: null });
    await expect(auth.signOut()).rejects.toThrow("Sign-out unavailable");

    await auth.signOut();
    expect(clearOnLogout).toHaveBeenCalledTimes(1);
    expect(auth.user).toBeNull();
    expect(auth.profile).toBeNull();
  });
});
