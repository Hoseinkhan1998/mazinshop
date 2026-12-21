<script setup lang="ts">
import { computed, ref } from "vue";
import { useArticlesStore } from "~/stores/articles";
import { formatPersianDate } from "~/utils/format";
import {
  ARTICLE_FALLBACK_IMAGE,
  buildArticleJsonLd,
  isHtmlContent,
  resolveArticleImage,
  sanitizeArticleHtml,
} from "~/utils/articles";
import { buildCanonicalUrl, resolveAbsoluteImageUrl } from "~/utils/seo";

const route = useRoute();
const store = useArticlesStore();
const failedImages = ref<Set<string>>(new Set());

const slug = computed(() => String(route.params.slug || ""));

const { data: article, pending, refresh } = await useAsyncData(
  () => `article-${slug.value}`,
  async () => await store.fetchArticleBySlug(slug.value),
  { watch: [slug] },
);

const coverImage = computed(() => resolveArticleImage(article.value?.image_url, failedImages.value, ARTICLE_FALLBACK_IMAGE));
const hasHtml = computed(() => isHtmlContent(article.value?.content));
const safeHtmlContent = computed(() => (hasHtml.value ? sanitizeArticleHtml(article.value?.content) : ""));

const markImageFailed = (url: string | null | undefined) => {
  const trimmed = typeof url === "string" ? url.trim() : "";
  if (!trimmed || trimmed === ARTICLE_FALLBACK_IMAGE || failedImages.value.has(trimmed)) return;
  const next = new Set(failedImages.value);
  next.add(trimmed);
  failedImages.value = next;
};

const articleCanonicalUrl = computed(() => buildCanonicalUrl(`/articles/${encodeURIComponent(slug.value)}`));

useSeoMeta({
  title: () => (article.value ? `${article.value.title} | مزین شاپ` : "مقاله | مزین شاپ"),
  description: () => article.value?.excerpt || "مقالات و راهنمای خرید مزین شاپ",
  ogTitle: () => article.value?.title || "مزین شاپ",
  ogDescription: () => article.value?.excerpt || "",
  ogImage: () => resolveAbsoluteImageUrl(article.value?.image_url),
  ogUrl: () => articleCanonicalUrl.value,
  ogType: "article",
  twitterCard: "summary_large_image",
});

const jsonLd = computed(() => buildArticleJsonLd(article.value));

useHead(() => ({
  link: [{ rel: "canonical", href: articleCanonicalUrl.value }],
  script: jsonLd.value
    ? [
        {
          type: "application/ld+json",
          innerHTML: JSON.stringify(jsonLd.value),
        },
      ]
    : [],
}));
</script>

<template>
  <div class="page-container py-6 pb-12 sm:py-10">
    <!-- Loading skeleton -->
    <div v-if="pending || store.loading" class="mx-auto max-w-4xl" aria-busy="true" aria-label="در حال بارگذاری مقاله">
      <div class="mb-6 h-5 w-48 animate-pulse rounded bg-stone-200 motion-reduce:animate-none"></div>
      <div class="overflow-hidden rounded-panel border-[1px] border-brand-200 bg-[#fff] shadow-resting">
        <div class="aspect-[16/9] w-full animate-pulse bg-stone-200 motion-reduce:animate-none"></div>
        <div class="flex flex-col gap-4 p-5 sm:p-8">
          <div class="h-8 w-3/4 animate-pulse rounded bg-stone-200 motion-reduce:animate-none"></div>
          <div class="h-4 w-full animate-pulse rounded bg-stone-200 motion-reduce:animate-none"></div>
          <div class="h-4 w-5/6 animate-pulse rounded bg-stone-200 motion-reduce:animate-none"></div>
        </div>
      </div>
    </div>

    <!-- Error + Retry -->
    <div v-else-if="store.articleError" role="alert" class="mx-auto max-w-2xl rounded-panel border-[1px] border-error/25 bg-brand-50/60">
      <UiEmptyState
        icon="mdi-alert-circle-outline"
        title="خطا در دریافت مقاله"
        :description="store.articleError"
        action-label="تلاش مجدد"
        @action="refresh()" />
    </div>

    <!-- Not found -->
    <div v-else-if="!article" class="mx-auto max-w-2xl rounded-panel border-[1px] border-dashed border-brand-300 bg-brand-50/60">
      <UiEmptyState
        icon="mdi-file-document-remove-outline"
        title="مقاله مورد نظر یافت نشد"
        description="ممکن است نشانی مقاله تغییر کرده یا این مطلب حذف شده باشد."
        action-label="بازگشت به مقالات"
        action-to="/articles" />
    </div>

    <!-- Article detail -->
    <div v-else class="mx-auto max-w-4xl">
      <!-- Breadcrumb -->
      <nav aria-label="مسیر صفحه" class="mb-4 flex flex-wrap items-center gap-1.5 text-xs text-stone-600">
        <NuxtLink to="/" class="inline-flex min-h-11 items-center rounded px-1 hover:text-primary focus-visible:outline-2 focus-visible:outline-primary">خانه</NuxtLink>
        <v-icon icon="mdi-chevron-left" size="16" class="text-stone-400" aria-hidden="true" />
        <NuxtLink to="/articles" class="inline-flex min-h-11 items-center rounded px-1 hover:text-primary focus-visible:outline-2 focus-visible:outline-primary">مقالات</NuxtLink>
        <v-icon icon="mdi-chevron-left" size="16" class="text-stone-400" aria-hidden="true" />
        <span class="truncate max-w-[200px] sm:max-w-sm text-stone-800 font-bold">{{ article.title }}</span>
      </nav>

      <article class="overflow-hidden rounded-panel border-[1px] border-brand-200 bg-[#fff] shadow-resting">
        <!-- Cover image separated from title so 360px never clips headlines -->
        <div class="aspect-[16/9] w-full overflow-hidden bg-stone-100 sm:aspect-[21/9]">
          <img
            :src="coverImage"
            :alt="article.image_alt || article.title"
            class="h-full w-full object-cover"
            @error="markImageFailed(article.image_url)" />
        </div>

        <header class="border-b border-brand-200/70 p-5 sm:p-8">
          <div class="mb-3 flex flex-wrap items-center gap-2 text-xs text-stone-500">
            <v-icon icon="mdi-calendar-outline" size="16" class="text-brand-500" aria-hidden="true" />
            <time :datetime="article.created_at">{{ formatPersianDate(article.created_at) }}</time>
          </div>

          <h1 class="page-title font-black leading-heading text-stone-900 wrap-anywhere">
            {{ article.title }}
          </h1>

          <p v-if="article.excerpt" class="mt-3 max-w-[46rem] text-sm leading-body text-stone-600 sm:text-base">
            {{ article.excerpt }}
          </p>
        </header>

        <div class="p-5 sm:p-8">
          <div
            v-if="!hasHtml"
            class="max-w-[46rem] text-sm leading-body text-stone-700 whitespace-pre-line sm:text-base">
            {{ article.content }}
          </div>

          <div
            v-else
            class="article-body max-w-[46rem] text-sm leading-body text-stone-700 sm:text-base"
            v-html="safeHtmlContent"></div>
        </div>
      </article>

      <div class="mt-6">
        <NuxtLink
          to="/articles"
          class="inline-flex min-h-11 items-center gap-2 rounded-control border-[1px] border-brand-200 bg-[#fff] px-4 text-sm font-bold text-stone-700 shadow-resting transition-colors hover:border-primary hover:bg-brand-50 hover:text-primary focus-visible:outline-2 focus-visible:outline-primary motion-reduce:transition-none">
          <v-icon icon="mdi-arrow-right" size="18" aria-hidden="true" />
          بازگشت به وبلاگ
        </NuxtLink>
      </div>
    </div>
  </div>
</template>

<style scoped>
.article-body :deep(h2) {
  font-size: 1.375rem;
  font-weight: 900;
  line-height: 1.4;
  color: var(--color-stone-900, #1c1917);
  margin-top: 1.75em;
  margin-bottom: 0.75em;
}

.article-body :deep(h3) {
  font-size: 1.125rem;
  font-weight: 700;
  line-height: 1.45;
  color: var(--color-stone-800, #292524);
  margin-top: 1.5em;
  margin-bottom: 0.6em;
}

.article-body :deep(p) {
  margin-bottom: 1.25em;
}

.article-body :deep(ul),
.article-body :deep(ol) {
  padding-inline-start: 1.5rem;
  margin-bottom: 1.25em;
}

.article-body :deep(ul) {
  list-style-type: disc;
}

.article-body :deep(ol) {
  list-style-type: decimal;
}

.article-body :deep(li) {
  margin-bottom: 0.45em;
}

.article-body :deep(a) {
  color: var(--color-brand-600, #6d5842);
  font-weight: 700;
  text-decoration: underline;
  text-underline-offset: 4px;
}

.article-body :deep(img) {
  max-width: 100%;
  height: auto;
  border-radius: 1rem;
  margin: 1.25em 0;
}
</style>
