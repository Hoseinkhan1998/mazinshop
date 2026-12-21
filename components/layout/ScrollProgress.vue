<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from "vue";
import { computeScrollProgress } from "~/utils/motion";

const progress = ref(0);
const hasOverflow = ref(false);
const reducedMotion = ref(false);

let rafId: number | null = null;
let mediaQuery: MediaQueryList | null = null;

function updateProgress() {
  rafId = null;
  if (!import.meta.client || reducedMotion.value) return;

  const doc = document.documentElement;
  const scrollHeight = doc.scrollHeight;
  const innerHeight = window.innerHeight;
  hasOverflow.value = scrollHeight - innerHeight > 2;
  progress.value = computeScrollProgress(window.scrollY, scrollHeight, innerHeight);
}

function scheduleUpdate() {
  if (rafId !== null) return;
  rafId = window.requestAnimationFrame(updateProgress);
}

function onReducedMotionChange(event: MediaQueryListEvent) {
  reducedMotion.value = event.matches;
  if (!event.matches) {
    scheduleUpdate();
  }
}

onMounted(() => {
  if (!import.meta.client) return;

  if (typeof window.matchMedia === "function") {
    mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    reducedMotion.value = mediaQuery.matches;
    mediaQuery.addEventListener("change", onReducedMotionChange);
  }

  updateProgress();
  window.addEventListener("scroll", scheduleUpdate, { passive: true });
  window.addEventListener("resize", scheduleUpdate, { passive: true });
});

onBeforeUnmount(() => {
  if (!import.meta.client) return;
  window.removeEventListener("scroll", scheduleUpdate);
  window.removeEventListener("resize", scheduleUpdate);
  mediaQuery?.removeEventListener("change", onReducedMotionChange);
  if (rafId !== null) {
    window.cancelAnimationFrame(rafId);
    rafId = null;
  }
});
</script>

<template>
  <div
    v-show="!reducedMotion && hasOverflow"
    aria-hidden="true"
    class="pointer-events-none fixed inset-x-0 top-0 z-(--z-header) h-[2px] motion-reduce:hidden">
    <div
      class="h-full w-full origin-right bg-gradient-to-l from-brand-400 via-brand-600 to-brand-400 will-change-transform"
      :style="{ transform: `scaleX(${progress})` }" />
  </div>
</template>
