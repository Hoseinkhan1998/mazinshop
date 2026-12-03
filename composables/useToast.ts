// composables/useToast.ts
// Toast stack: up to MAX_TOASTS visible at once, newest on top, each auto-dismisses.
import { useState } from "#app";
import { readonly } from "vue";

export type ToastType = "success" | "error" | "info";
export interface ToastItem {
  id: number;
  message: string;
  type: `alert-${ToastType}`;
}

const MAX_TOASTS = 3;
const TOAST_DURATION_MS = 5000;

export const useToast = () => {
  const toasts = useState<ToastItem[]>("toasts", () => []);
  const seq = useState<number>("toast_seq", () => 0);

  const dismiss = (id: number) => {
    toasts.value = toasts.value.filter((t) => t.id !== id);
  };

  // public API is unchanged: trigger(message, type)
  const trigger = (message: string, type: ToastType = "success") => {
    seq.value += 1;
    const id = seq.value;
    // newest first; oldest toasts beyond the limit are dropped
    toasts.value = [{ id, message, type: `alert-${type}` as const }, ...toasts.value].slice(0, MAX_TOASTS);
    if (import.meta.client) setTimeout(() => dismiss(id), TOAST_DURATION_MS);
  };

  return {
    toasts: readonly(toasts),
    dismiss,
    trigger,
  };
};
