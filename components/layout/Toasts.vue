<script setup lang="ts">
import { useToast, type ToastItem } from "~/composables/useToast";

const { toasts, dismiss } = useToast();

const icons: Record<ToastItem["type"], string> = {
  "alert-success": "mdi-check-circle",
  "alert-error": "mdi-alert",
  "alert-info": "mdi-information",
};
</script>

<template>
  <!-- start = right side in RTL; full width minus margins on mobile, at most 400px from sm -->
  <TransitionGroup
    name="toast-slide"
    tag="div"
    class="fixed top-4 start-4 end-4 sm:end-auto sm:w-max sm:max-w-[400px] z-(--z-toast) flex flex-col items-stretch gap-2 pointer-events-none"
    aria-live="polite">
    <div
      v-for="t in toasts"
      :key="t.id"
      :role="t.type === 'alert-error' ? 'alert' : 'status'"
      class="toast-item pointer-events-auto flex items-center gap-2 rounded-input shadow-overlay ps-4 pe-1 py-0.5 text-sm font-bold text-white"
      :class="t.type">
      <v-icon :icon="icons[t.type]" class="!text-2xl shrink-0" aria-hidden="true" />
      <span class="flex-1 py-2 leading-6">{{ t.message }}</span>
      <button
        type="button"
        class="shrink-0 h-11 w-11 flex items-center justify-center rounded-control cursor-pointer hover:bg-black/10 focus-visible:outline-2 focus-visible:outline-white"
        aria-label="بستن پیام"
        @click="dismiss(t.id)">
        <v-icon icon="mdi-close" size="20" aria-hidden="true" />
      </button>
    </div>
  </TransitionGroup>
</template>

<style scoped>
.toast-item.alert-success {
  background: oklch(76% 0.177 163.223);
}
.toast-item.alert-error {
  background: oklch(71% 0.194 13.428);
}
.toast-item.alert-info {
  background: oklch(74% 0.16 232.661);
}

.toast-slide-enter-active,
.toast-slide-leave-active {
  transition: all 0.5s ease-in-out;
}
.toast-slide-leave-active {
  position: absolute;
  inset-inline: 0;
}
.toast-slide-move {
  transition: transform 0.4s ease;
}
.toast-slide-enter-from,
.toast-slide-leave-to {
  transform: translateX(100%);
  opacity: 0;
}

@media (prefers-reduced-motion: reduce) {
  .toast-slide-enter-active,
  .toast-slide-leave-active,
  .toast-slide-move {
    transition: opacity 0.2s linear;
  }
  .toast-slide-enter-from,
  .toast-slide-leave-to {
    transform: none;
  }
}
</style>
