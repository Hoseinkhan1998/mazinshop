<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useId, watch } from "vue";
import { useProductSuggestions } from "~/composables/useProductSuggestions";
import { useTypesStore } from "~/stores/types";
import { searchDestination, suggestionPrice, type SearchProduct } from "~/utils/productSearch";
import { formatNumber } from "~/utils/format";

const props = defineProps<{ open: boolean }>();
const emit = defineEmits<{ "update:open": [open: boolean] }>();
const route = useRoute();
const router = useRouter();
const typesStore = useTypesStore();
const input = ref<HTMLInputElement>();
const root = ref<HTMLElement>();
const form = ref<HTMLFormElement>();
const panel = ref<HTMLElement>();
const text = ref("");
const composing = ref(false);
const active = ref(-1);
const listId = useId();
const fallback = "/images/type-default.jpg";
const { status, results, clear, search } = useProductSuggestions(async (q, signal) =>
  (await $fetch<{ products: SearchProduct[] }>("/api/search", { query: { q }, signal })).products,
);
const visibleProducts = computed(() => results.value.slice(0, 5));
const categories = computed(() => {
  const found = new Map<number, string>();
  for (const product of results.value) {
    if (product.type_id == null || found.has(product.type_id)) continue;
    const name = product.types?.typename ?? typesStore.types.find((type) => type.id === product.type_id)?.typename;
    if (name) found.set(product.type_id, name);
  }
  return [...found].slice(0, 5);
});
const announcement = computed(() => {
  if (status.value === "loading") return "در حال جست‌وجو…";
  if (status.value === "error") return "جست‌وجو انجام نشد.";
  if (status.value === "success") return visibleProducts.value.length
    ? formatNumber(visibleProducts.value.length) + " پیشنهاد محصول"
    : "محصولی پیدا نشد.";
  return "";
});
const optionId = (index: number) => listId + "-option-" + index;

function close() {
  clear();
  active.value = -1;
  emit("update:open", false);
}

function escape() {
  if (!props.open) return;
  close();
  input.value?.focus();
}

function update(delay?: number) {
  active.value = -1;
  if (composing.value || text.value.trim().length < 2) {
    close();
    return;
  }
  emit("update:open", true);
  search(text.value, delay);
  void nextTick(sizePanel);
}

function clearText() {
  text.value = "";
  close();
  input.value?.focus();
}

function submit(type?: number) {
  if (composing.value) return;
  const destination = searchDestination(text.value, type);
  if (!destination) return;
  close();
  void router.push(destination);
}

function select(product: SearchProduct) {
  close();
  void router.push({ path: "/products/" + product.id });
}

function onKey(event: KeyboardEvent) {
  if (event.isComposing || composing.value) return;
  if (event.key === "Escape" && props.open) {
    event.preventDefault();
    event.stopPropagation();
    close();
  }
  const direction = event.key === "ArrowDown" ? 1 : event.key === "ArrowUp" ? -1 : 0;
  if (direction && text.value.trim().length >= 2) {
    event.preventDefault();
    if (!props.open) update();
    const length = visibleProducts.value.length;
    if (!length) return;
    active.value = active.value < 0 && direction < 0 ? length - 1 : (active.value + direction + length) % length;
    void nextTick(() => document.getElementById(optionId(active.value))?.scrollIntoView({ block: "nearest" }));
  }
  if (event.key === "Enter") {
    event.preventDefault();
    const product = props.open ? visibleProducts.value[active.value] : undefined;
    if (product) select(product);
    else submit();
  }
}

function dismissOutside(event: Event) {
  if (props.open && !root.value?.contains(event.target as Node)) close();
}

function sizePanel() {
  if (!form.value || !panel.value) return;
  const viewport = window.visualViewport;
  const bottom = viewport ? viewport.height + viewport.offsetTop : window.innerHeight;
  panel.value.style.maxHeight = Math.max(0, bottom - form.value.getBoundingClientRect().bottom - 16) + "px";
}

function imageFallback(event: Event) {
  const image = event.target as HTMLImageElement;
  if (image.getAttribute("src") !== fallback) image.src = fallback;
}

watch(() => props.open, (open) => {
  if (!open) {
    clear();
    active.value = -1;
  }
});
watch(() => route.fullPath, close);

onMounted(() => {
  document.addEventListener("pointerdown", dismissOutside);
  document.addEventListener("focusin", dismissOutside);
  window.addEventListener("resize", sizePanel);
  window.visualViewport?.addEventListener("resize", sizePanel);
  window.visualViewport?.addEventListener("scroll", sizePanel);
});
onBeforeUnmount(() => {
  clear();
  document.removeEventListener("pointerdown", dismissOutside);
  document.removeEventListener("focusin", dismissOutside);
  window.removeEventListener("resize", sizePanel);
  window.visualViewport?.removeEventListener("resize", sizePanel);
  window.visualViewport?.removeEventListener("scroll", sizePanel);
});
</script>

<template>
  <div ref="root" class="relative min-w-0" @keydown.esc="escape">
    <form ref="form" role="search" class="flex items-center rounded-input border border-brand-300 bg-white focus-within:ring-2 focus-within:ring-primary" @submit.prevent="submit()">
      <input
        ref="input"
        :value="text"
        type="text"
        role="combobox"
        aria-label="جست‌وجوی محصولات"
        aria-autocomplete="list"
        :aria-expanded="open"
        :aria-controls="open ? listId : undefined"
        :aria-activedescendant="open && active >= 0 ? optionId(active) : undefined"
        autocomplete="off"
        placeholder="نام یا کد محصول"
        class="min-h-11 min-w-0 flex-1 rounded-input ps-3 text-sm text-stone-900 outline-none placeholder:text-stone-600"
        @input="text = ($event.target as HTMLInputElement).value; if (!composing) update()"
        @compositionstart="composing = true; close()"
        @compositionend="composing = false; text = ($event.target as HTMLInputElement).value; update()"
        @keydown="onKey" />
      <button v-if="text" type="button" class="grid size-11 shrink-0 place-items-center rounded-control hover:bg-brand-100 focus-visible:outline-2 focus-visible:outline-primary" aria-label="پاک کردن جست‌وجو" @click="clearText">
        <v-icon icon="mdi-close" aria-hidden="true" />
      </button>
      <button type="submit" class="grid size-11 shrink-0 place-items-center rounded-control hover:bg-brand-100 focus-visible:outline-2 focus-visible:outline-primary disabled:text-stone-400" aria-label="نمایش نتایج جست‌وجو" :disabled="!text.trim()">
        <v-icon icon="mdi-magnify" aria-hidden="true" />
      </button>
    </form>

    <span class="sr-only" role="status">{{ open ? announcement : "" }}</span>
    <div v-if="open" ref="panel" class="absolute inset-x-0 top-full z-10 mt-2 max-h-[60dvh] overflow-y-auto overscroll-contain rounded-card border border-brand-200 bg-white p-2 text-sm text-stone-800 shadow-overlay">
      <p v-if="status !== 'success' || !visibleProducts.length" class="px-3 py-2">{{ announcement }}</p>
      <ul :id="listId" role="listbox" aria-label="پیشنهادهای محصول" :aria-busy="status === 'loading'">
        <li
          v-for="(product, index) in visibleProducts"
          :id="optionId(index)"
          :key="product.id"
          role="option"
          :aria-selected="active === index"
          class="flex min-h-11 cursor-pointer items-center gap-3 rounded-input p-2 hover:bg-brand-50"
          :class="{ 'bg-brand-100 outline-1 -outline-offset-1 outline-primary': active === index }"
          @mousedown.prevent
          @click="select(product)">
          <img :src="product.image_urls?.[0] || fallback" alt="" class="size-12 shrink-0 rounded-control object-cover" @error="imageFallback" />
          <div class="min-w-0 grow">
            <p class="break-words font-bold">{{ product.title }}</p>
            <p v-if="product.types?.typename" class="text-xs text-stone-600">{{ product.types.typename }}</p>
            <UiPriceTag v-bind="suggestionPrice(product)" size="sm" />
          </div>
        </li>
      </ul>
      <div class="mt-1 flex flex-wrap gap-1 border-t border-brand-200 pt-1">
        <button v-if="status === 'error'" type="button" class="search-action" @click="input?.focus(); update(0)">تلاش دوباره</button>
        <button v-for="[id, name] in categories" :key="id" type="button" class="search-action" @click="submit(id)">جست‌وجو در {{ name }}</button>
        <button type="button" class="search-action font-bold" @click="submit()">همهٔ نتایج</button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.search-action {
  min-height: 44px;
  min-width: 44px;
  padding-inline: 0.75rem;
  border-radius: var(--radius-control);
  color: var(--color-brand-800);
}
.search-action:hover {
  background: var(--color-brand-100);
}
.search-action:focus-visible {
  outline: 2px solid var(--color-brand-600);
  outline-offset: -2px;
}
</style>
