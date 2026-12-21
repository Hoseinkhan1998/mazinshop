<script setup lang="ts">
import { ref } from "vue";
import { useArticlesStore } from "~/stores/articles";
import { formatPersianDate } from "~/utils/format";
import { ARTICLE_FALLBACK_IMAGE, resolveArticleImage } from "~/utils/articles";
import { buildCanonicalUrl } from "~/utils/seo";

const store = useArticlesStore();
const failedImages = ref<Set<string>>(new Set());

useSeoMeta({
  title: "وبلاگ و مقالات | مزین شاپ",
  description: "جدیدترین مقالات، راهنمای خرید و ایده‌های چیدمان و دکوراسیون خانه در مزین شاپ.",
  ogTitle: "وبلاگ و مقالات | مزین شاپ",
  ogDescription: "جدیدترین مقالات، راهنمای خرید و ایده‌های چیدمان و دکوراسیون خانه در مزین شاپ.",
  ogUrl: buildCanonicalUrl("/articles"),
  ogType: "website",
});
useHead({
  link: [{ rel: "canonical", href: buildCanonicalUrl("/articles") }],
});

const { pending, refresh } = await useAsyncData("articles", async () => {
  await store.fetchPublicArticles();
  return true;
});

const getCoverImage = (url: string | null | undefined) => resolveArticleImage(url, failedImages.value, ARTICLE_FALLBACK_IMAGE);

const markImageFailed = (url: string | null | undefined) => {
  const trimmed = typeof url === "string" ? url.trim() : "";
  if (!trimmed || trimmed === ARTICLE_FALLBACK_IMAGE || failedImages.value.has(trimmed)) return;
  const next = new Set(failedImages.value);
  next.add(trimmed);
  failedImages.value = next;
};
</script>

<template>
  <div class="page-container py-6 pb-12 sm:py-10">
    <header class="mb-8 text-center sm:mb-10">
      <h1 class="page-title font-black text-stone-900">وبلاگ و مقالات</h1>
      <p class="mx-auto mt-2 max-w-2xl text-sm leading-body text-stone-600 sm:text-base">
        جدیدترین نکات چیدمان، راهنمای خرید و مقالات تخصصی دکوراسیون خانه.
      </p>
    </header>

    <!-- Loading skeleton -->
    <div
      v-if="pending || store.loading"
      class="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3"
      aria-busy="true"
      aria-label="در حال بارگذاری مقالات">
      <div v-for="n in 3" :key="n" class="overflow-hidden rounded-card border-[1px] border-brand-200 bg-[#fff] shadow-resting">
        <div class="aspect-[16/10] w-full animate-pulse bg-brand-100/80 motion-reduce:animate-none"></div>
        <div class="flex flex-col gap-3 p-5">
          <div class="h-5 w-4/5 animate-pulse rounded bg-stone-200 motion-reduce:animate-none"></div>
          <div class="h-4 w-full animate-pulse rounded bg-stone-200 motion-reduce:animate-none"></div>
          <div class="h-4 w-2/3 animate-pulse rounded bg-stone-200 motion-reduce:animate-none"></div>
          <div class="mt-2 h-4 w-1/3 animate-pulse rounded bg-stone-200 motion-reduce:animate-none"></div>
        </div>
      </div>
    </div>

    <!-- Error + Retry -->
    <div v-else-if="store.listError" role="alert" class="rounded-panel border-[1px] border-error/25 bg-brand-50/60">
      <UiEmptyState
        icon="mdi-alert-circle-outline"
        title="خطا در دریافت مقالات"
        :description="store.listError"
        action-label="تلاش مجدد"
        @action="refresh()" />
    </div>

    <!-- Empty state -->
    <div v-else-if="store.articles.length === 0" class="rounded-panel border-[1px] border-dashed border-brand-300 bg-brand-50/60">
      <UiEmptyState
        icon="mdi-text-box-remove-outline"
        title="هنوز مقاله‌ای منتشر نشده است"
        description="به‌زودی مقالات و راهنماهای جدید در این بخش منتشر می‌شوند."
        action-label="بازگشت به فروشگاه"
        action-to="/products" />
    </div>

    <!-- Articles grid -->
    <div v-else class="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
      <article
        v-for="article in store.articles"
        :key="article.id"
        class="group flex h-full flex-col overflow-hidden rounded-card border-[1px] border-brand-200 bg-[#fff] shadow-resting transition-colors duration-300 hover:border-brand-400 motion-reduce:transition-none">
        <NuxtLink
          :to="`/articles/${article.slug}`"
          class="block aspect-[16/10] overflow-hidden bg-brand-100/70 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-primary">
          <img
            :src="getCoverImage(article.image_url)"
            :alt="article.image_alt || article.title"
            loading="lazy"
            class="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100"
            @error="markImageFailed(article.image_url)" />
        </NuxtLink>

        <div class="flex flex-1 flex-col p-5">
          <h2 class="line-clamp-2 text-lg font-bold leading-heading text-stone-900">
            <NuxtLink
              :to="`/articles/${article.slug}`"
              class="hover:text-primary focus-visible:outline-2 focus-visible:outline-primary">
              {{ article.title }}
            </NuxtLink>
          </h2>

          <p v-if="article.excerpt" class="mt-2.5 line-clamp-3 text-sm leading-body text-stone-600">
            {{ article.excerpt }}
          </p>

          <div class="mt-auto flex items-center justify-between gap-3 border-t border-brand-200/70 pt-4">
            <time class="text-xs text-stone-500" :datetime="article.created_at">
              {{ formatPersianDate(article.created_at) }}
            </time>

            <NuxtLink
              :to="`/articles/${article.slug}`"
              class="inline-flex min-h-11 items-center gap-1.5 rounded-control px-2.5 text-xs font-bold text-primary hover:bg-brand-50 focus-visible:outline-2 focus-visible:outline-primary sm:text-sm">
              ادامه مطلب
              <v-icon icon="mdi-arrow-left" size="18" aria-hidden="true" />
            </NuxtLink>
          </div>
        </div>
      </article>
    </div>
  </div>
</template>
