<script setup lang="ts">
import type { ProductType } from "~/stores/types";

const props = defineProps<{
  categories: ProductType[];
  status: "loading" | "ready" | "error";
  vertical?: boolean;
}>();
defineEmits<{ retry: [] }>();
const route = useRoute();
const links = computed(() => [
  { path: "/products", label: "همهٔ محصولات", type: undefined },
  ...props.categories.map((category) => ({ path: "/products", label: category.typename, type: String(category.id) })),
  { path: "/articles", label: "مقاله‌ها", type: undefined },
  { path: "/contactus", label: "تماس با ما", type: undefined },
]);
function isCurrent(link: (typeof links.value)[number]) {
  if (route.path !== link.path) return false;
  if (link.path !== "/products") return true;
  return !route.query.search && !route.query.discounted && route.query.type === link.type;
}
</script>

<template>
  <ul class="flex items-stretch gap-1 text-sm" :class="vertical ? 'flex-col' : 'min-w-max'">
    <li v-for="link in links" :key="link.type ?? link.path">
      <NuxtLink
        :to="{ path: link.path, query: link.type ? { type: link.type } : {} }"
        :aria-current="isCurrent(link) ? 'page' : undefined"
        class="flex min-h-11 items-center rounded-control px-3 text-brand-900 hover:bg-brand-100 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary"
        :class="isCurrent(link) ? 'bg-brand-100 font-bold underline underline-offset-4' : ''">
        {{ link.label }}
      </NuxtLink>
    </li>
    <li v-if="status === 'loading'" class="flex min-h-11 items-center px-3 text-stone-600" role="status">در حال بارگذاری دسته‌ها…</li>
    <li v-else-if="status === 'error'" class="flex flex-wrap items-center px-2">
      <span class="px-1 text-error" role="status">بارگذاری دسته‌ها انجام نشد.</span>
      <button type="button" class="min-h-11 rounded-control px-3 font-bold text-primary underline focus-visible:outline-2 focus-visible:outline-primary" @click="$emit('retry')">
        تلاش دوباره
      </button>
    </li>
    <li v-else-if="!categories.length" class="flex min-h-11 items-center px-3 text-stone-600" role="status">دسته‌ای برای نمایش وجود ندارد.</li>
  </ul>
</template>
