<script setup lang="ts">
// Shared layout of the information pages: title, date, contents and links to the other pages.
import { companyPages, shoppingPages } from "~/config/sitePages";
import { formatPersianDate } from "~/utils/format";

const props = defineProps<{
  title: string;
  /** ISO date; only policy pages show it */
  updated?: string;
  /** ids must match the <section id> elements in the default slot */
  toc?: { id: string; title: string }[];
}>();

const route = useRoute();
const otherPages = computed(() => [...shoppingPages, ...companyPages].filter((p) => p.to !== route.path));
</script>

<template>
  <div class="page-container py-2 lg:py-6">
    <div class="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_16rem] gap-10 lg:gap-12 items-start">
      <article class="min-w-0 max-w-[46rem] w-full">
        <header class="mb-8 pb-5 border-b border-brand-200">
          <h1 class="page-title text-stone-900">{{ props.title }}</h1>
          <p v-if="props.updated" class="mt-3 text-xs text-stone-500">آخرین به‌روزرسانی: {{ formatPersianDate(props.updated) }}</p>
        </header>
        <div class="info-content">
          <slot />
        </div>
      </article>

      <aside class="lg:sticky lg:top-[calc(var(--header-height)+1rem)] space-y-8 text-sm">
        <nav v-if="props.toc?.length" class="hidden lg:block" aria-label="فهرست این صفحه">
          <p class="font-bold text-stone-900 mb-2">در این صفحه</p>
          <ul class="border-s border-brand-200 ps-3 space-y-1">
            <li v-for="item in props.toc" :key="item.id">
              <a :href="`#${item.id}`" class="block py-1 leading-6 text-stone-600 hover:text-primary">{{ item.title }}</a>
            </li>
          </ul>
        </nav>
        <nav aria-label="صفحه‌های دیگر" class="rounded-card bg-brand-50 p-4">
          <p class="font-bold text-stone-900 mb-2">صفحه‌های دیگر</p>
          <ul class="grid grid-cols-2 lg:grid-cols-1 gap-x-4">
            <li v-for="page in otherPages" :key="page.to">
              <NuxtLink :to="page.to" class="flex items-center min-h-11 lg:min-h-9 text-stone-700 hover:text-primary">{{ page.label }}</NuxtLink>
            </li>
          </ul>
        </nav>
      </aside>
    </div>
  </div>
</template>

<style scoped>
.info-content {
  color: var(--color-stone-700);
  line-height: var(--leading-body);
  overflow-wrap: anywhere;
}
.info-content :deep(section) {
  scroll-margin-top: calc(var(--header-height) + 1rem);
  margin-bottom: 2rem;
}
.info-content :deep(h2) {
  font-size: 1.25rem;
  font-weight: 700;
  line-height: var(--leading-heading);
  color: var(--color-stone-900);
  margin-bottom: 0.75rem;
}
.info-content :deep(p) {
  margin-bottom: 0.75rem;
}
.info-content :deep(ul),
.info-content :deep(ol) {
  margin-bottom: 0.75rem;
  padding-inline-start: 1.25rem;
}
.info-content :deep(ul) {
  list-style: disc;
}
.info-content :deep(ol) {
  list-style: persian;
}
.info-content :deep(li) {
  margin-bottom: 0.25rem;
}
.info-content :deep(a) {
  color: var(--color-primary);
  font-weight: 700;
  text-decoration: underline;
  text-underline-offset: 4px;
}
</style>
