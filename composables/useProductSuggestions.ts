import { ref } from "vue";
import type { SearchProduct } from "~/utils/productSearch";

type Status = "idle" | "loading" | "success" | "error";

export function useProductSuggestions(fetchProducts: (query: string, signal: AbortSignal) => Promise<SearchProduct[]>) {
  const status = ref<Status>("idle");
  const results = ref<SearchProduct[]>([]);
  let pending: ReturnType<typeof setTimeout> | undefined;
  let controller: AbortController | undefined;

  function clear() {
    clearTimeout(pending);
    controller?.abort();
    controller = undefined;
    status.value = "idle";
    results.value = [];
  }

  function search(text: string, delay = 350) {
    clear();
    const query = text.trim();
    if (query.length < 2) return;
    const request = new AbortController();
    controller = request;
    status.value = "loading";
    pending = setTimeout(async () => {
      try {
        const products = await fetchProducts(query, request.signal);
        if (request.signal.aborted) return;
        results.value = products;
        status.value = "success";
      } catch {
        if (!request.signal.aborted) status.value = "error";
      }
    }, delay);
  }

  return { status, results, clear, search };
}
