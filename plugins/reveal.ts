import { defineNuxtPlugin } from "nuxt/app";
import type { DirectiveBinding } from "vue";

interface RevealBindingValue {
  delay?: number;
  threshold?: number;
  rootMargin?: string;
}

const observerMap = new WeakMap<HTMLElement, IntersectionObserver>();

function getVariantClass(modifiers: DirectiveBinding["modifiers"]): string {
  if (modifiers.scale) return "reveal-scale";
  if (modifiers.fade) return "reveal-fade";
  return "reveal-up";
}

function getDelayMs(value: unknown): number {
  if (typeof value === "number" && Number.isFinite(value) && value > 0) {
    return value;
  }
  if (value && typeof value === "object" && "delay" in value) {
    const delay = (value as RevealBindingValue).delay;
    if (typeof delay === "number" && Number.isFinite(delay) && delay > 0) {
      return delay;
    }
  }
  return 0;
}

function cleanupObserver(el: HTMLElement) {
  const existing = observerMap.get(el);
  if (existing) {
    existing.disconnect();
    observerMap.delete(el);
  }
}

export default defineNuxtPlugin((nuxtApp) => {
  nuxtApp.vueApp.directive("reveal", {
    getSSRProps() {
      return {};
    },
    mounted(el: HTMLElement, binding: DirectiveBinding<RevealBindingValue | number | undefined>) {
      if (!import.meta.client) return;

      const variantClass = getVariantClass(binding.modifiers);
      el.classList.add("reveal", variantClass, "reveal-ready");

      const delay = getDelayMs(binding.value);
      if (delay > 0) {
        el.style.transitionDelay = `${delay}ms`;
      }

      const prefersReducedMotion =
        typeof window !== "undefined" &&
        typeof window.matchMedia === "function" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      if (prefersReducedMotion || typeof IntersectionObserver === "undefined") {
        el.classList.add("is-revealed");
        return;
      }

      const rect = el.getBoundingClientRect();
      if (rect.top < window.innerHeight && rect.bottom > 0) {
        el.classList.add("is-revealed");
        return;
      }

      const valueObj = binding.value && typeof binding.value === "object" ? binding.value : {};
      const observer = new IntersectionObserver(
        (entries) => {
          if (entries.some((entry) => entry.isIntersecting)) {
            el.classList.add("is-revealed");
            cleanupObserver(el);
          }
        },
        {
          threshold: valueObj.threshold ?? 0.12,
          rootMargin: valueObj.rootMargin ?? "0px 0px -40px 0px",
        }
      );

      observerMap.set(el, observer);
      observer.observe(el);
    },
    unmounted(el: HTMLElement) {
      cleanupObserver(el);
    },
  });
});
