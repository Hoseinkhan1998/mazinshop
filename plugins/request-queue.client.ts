import { defineNuxtPlugin, useRouter } from "nuxt/app";
import { getRouteScope, useRequestQueue } from "~/composables/useRequestQueue";

export default defineNuxtPlugin(() => {
  const router = useRouter();
  const queue = useRequestQueue();

  router.beforeEach((to, from) => {
    if (to.path !== from.path) {
      queue.abortAllExcept(getRouteScope(to.path), { keepScopes: ["global"] });
    }
  });

  if (import.meta.dev && typeof window !== "undefined") {
    (window as Window & { __mazinRequestQueue?: { getSnapshot: typeof queue.getSnapshot } }).__mazinRequestQueue = {
      getSnapshot: () => queue.getSnapshot(),
    };
  }
});
