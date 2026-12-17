import { shallowRef } from "vue";

type ResourceStatus = "idle" | "loading" | "success" | "error";

export function useListingResource<T>(fetchValue: (key: string, signal: AbortSignal) => Promise<T>) {
  const data = shallowRef<T>();
  const status = shallowRef<ResourceStatus>("idle");
  let currentKey: string | null = null;
  let controller: AbortController | undefined;

  async function load(key: string | null, retry = false) {
    if (key === currentKey && !retry) return;
    currentKey = key;
    controller?.abort();
    controller = undefined;
    data.value = undefined;
    if (key === null) {
      status.value = "idle";
      return;
    }

    const request = new AbortController();
    controller = request;
    status.value = "loading";
    try {
      const result = await fetchValue(key, request.signal);
      if (request.signal.aborted) return;
      data.value = result;
      status.value = "success";
    } catch {
      if (!request.signal.aborted) status.value = "error";
    }
  }

  return { data, status, load };
}
