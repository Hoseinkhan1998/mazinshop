import { onBeforeUnmount, onMounted, ref, type Ref } from "vue";

export interface UseRevealOnScrollOptions {
  threshold?: number;
  rootMargin?: string;
  once?: boolean;
  delayMs?: number;
}

type TargetElement = HTMLElement | { $el?: HTMLElement | null } | null | undefined;

function unwrapElement(target: TargetElement): HTMLElement | null {
  if (!target) return null;
  if (typeof HTMLElement !== "undefined" && target instanceof HTMLElement) return target;
  if ("$el" in target && target.$el && typeof HTMLElement !== "undefined" && target.$el instanceof HTMLElement) {
    return target.$el;
  }
  return null;
}

export function useRevealOnScroll(
  targetRef: Ref<TargetElement>,
  options: UseRevealOnScrollOptions = {}
) {
  const threshold = options.threshold ?? 0.12;
  const rootMargin = options.rootMargin ?? "0px 0px -40px 0px";
  const once = options.once ?? true;
  const delayMs = options.delayMs ?? 0;

  if (!import.meta.client) {
    return { isVisible: ref(true) };
  }

  const prefersReducedMotion =
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (prefersReducedMotion) {
    return { isVisible: ref(true) };
  }

  const isVisible = ref(false);
  let observer: IntersectionObserver | null = null;
  let delayTimer: ReturnType<typeof setTimeout> | null = null;

  function cleanup() {
    if (observer) {
      observer.disconnect();
      observer = null;
    }
    if (delayTimer !== null) {
      clearTimeout(delayTimer);
      delayTimer = null;
    }
  }

  function reveal() {
    if (delayMs > 0) {
      delayTimer = setTimeout(() => {
        isVisible.value = true;
      }, delayMs);
    } else {
      isVisible.value = true;
    }
  }

  onMounted(() => {
    const el = unwrapElement(targetRef.value);
    if (!el || typeof IntersectionObserver === "undefined") {
      isVisible.value = true;
      return;
    }

    observer = new IntersectionObserver(
      (entries) => {
        const intersecting = entries.some((entry) => entry.isIntersecting);
        if (intersecting) {
          reveal();
          if (once) cleanup();
        } else if (!once) {
          if (delayTimer !== null) {
            clearTimeout(delayTimer);
            delayTimer = null;
          }
          isVisible.value = false;
        }
      },
      { threshold, rootMargin }
    );

    observer.observe(el);
  });

  onBeforeUnmount(() => {
    cleanup();
  });

  return { isVisible };
}
