import { onMounted, onBeforeUnmount, ref, type Ref } from "vue";
import { isAbortError, type RequestPriority, type RequestQueueHandle } from "~/utils/requestQueue";
import { getRouteScope, useRequestQueue } from "~/composables/useRequestQueue";

export interface UseSectionPriorityOptions {
  id?: string;
  scope?: string;
  initialPriority?: RequestPriority;
  rootMargin?: string;
}

export type SectionStatus = "idle" | "loading" | "ready" | "error";

type TargetElement = HTMLElement | { $el?: HTMLElement | null } | null | undefined;

function unwrapElement(target: TargetElement): HTMLElement | null {
  if (!target) return null;
  if (typeof HTMLElement !== "undefined" && target instanceof HTMLElement) return target;
  if ("$el" in target && target.$el && typeof HTMLElement !== "undefined" && target.$el instanceof HTMLElement) {
    return target.$el;
  }
  return null;
}

export function useSectionPriority<T>(
  targetRef: Ref<TargetElement>,
  taskFn: (signal: AbortSignal) => Promise<T>,
  options: UseSectionPriorityOptions = {}
) {
  const queue = useRequestQueue();
  const status = ref<SectionStatus>("idle");
  const error = ref<unknown | null>(null);

  const initialPriority: RequestPriority = options.initialPriority ?? 2;
  const rootMargin = options.rootMargin ?? "300px";
  const scope = options.scope ?? getRouteScope();

  let currentHandle: RequestQueueHandle<T> | null = null;
  let observer: IntersectionObserver | null = null;
  let unmounted = false;
  let isVisible = false;

  function cleanupObserver() {
    if (observer) {
      observer.disconnect();
      observer = null;
    }
  }

  function startTask(priority: RequestPriority) {
    currentHandle?.cancel();
    error.value = null;
    status.value = "loading";

    const handle = queue.enqueue<T>({
      id: options.id,
      priority,
      scope,
      run: taskFn,
    });
    currentHandle = handle;

    handle.promise.then(
      () => {
        if (unmounted || currentHandle?.id !== handle.id) return;
        status.value = "ready";
      },
      (err) => {
        if (unmounted || currentHandle?.id !== handle.id) return;
        if (isAbortError(err)) return;
        error.value = err;
        status.value = "error";
      }
    );
  }

  function setupObserver() {
    if (!import.meta.client || typeof IntersectionObserver === "undefined") return;
    const el = unwrapElement(targetRef.value);
    if (!el) return;

    cleanupObserver();
    observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          isVisible = true;
          currentHandle?.promote(1);
          cleanupObserver();
        }
      },
      { rootMargin }
    );
    observer.observe(el);
  }

  function retry() {
    if (unmounted) return;
    startTask(isVisible ? 1 : initialPriority);
  }

  onMounted(() => {
    unmounted = false;
    startTask(initialPriority);
    setupObserver();
  });

  onBeforeUnmount(() => {
    unmounted = true;
    cleanupObserver();
    currentHandle?.cancel();
    currentHandle = null;
  });

  return {
    status,
    error,
    retry,
  };
}
