import {
  createRequestQueue,
  type RequestQueue,
  type RequestQueueHandle,
  type RequestQueueTaskOptions,
} from "~/utils/requestQueue";

let clientQueue: RequestQueue | null = null;

function createSsrShimQueue(): RequestQueue {
  let counter = 0;

  return {
    enqueue<T>(options: RequestQueueTaskOptions<T>): RequestQueueHandle<T> {
      const id = options.id ?? `ssr_rq_${++counter}`;
      const controller = new AbortController();
      const promise = new Promise<T>((resolve, reject) => {
        Promise.resolve()
          .then(() => options.run(controller.signal))
          .then(resolve, reject);
      });

      return {
        id,
        promise,
        cancel: () => controller.abort(),
        promote: () => false,
      };
    },
    promote: () => false,
    cancelScope: () => 0,
    abortAllExcept: () => 0,
    clear: () => {},
    getSnapshot: () => ({
      activeCount: 0,
      queuedCount: 0,
      queuedByPriority: { 0: 0, 1: 0, 2: 0, 3: 0 },
      scopes: [],
    }),
  };
}

export function useRequestQueue(): RequestQueue {
  if (!import.meta.client) {
    return createSsrShimQueue();
  }
  if (!clientQueue) {
    clientQueue = createRequestQueue({ concurrency: 2 });
  }
  return clientQueue;
}

export function getRouteScope(path?: string): string {
  const raw =
    path ??
    (import.meta.client && typeof window !== "undefined" ? window.location.pathname : "/");
  const normalized = raw.split("?")[0]?.split("#")[0] || "/";
  return `route:${normalized}`;
}

export function scheduleIdle(fn: () => void, timeoutMs = 1500): () => void {
  if (!import.meta.client || typeof window === "undefined") {
    return () => {};
  }

  let cancelled = false;
  const run = () => {
    if (!cancelled) fn();
  };

  if (typeof window.requestIdleCallback === "function") {
    const id = window.requestIdleCallback(run, { timeout: timeoutMs });
    return () => {
      cancelled = true;
      window.cancelIdleCallback(id);
    };
  }

  const timer = window.setTimeout(run, Math.min(timeoutMs, 200));
  return () => {
    cancelled = true;
    window.clearTimeout(timer);
  };
}
