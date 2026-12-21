<script setup lang="ts">
import { computed, ref } from "vue";
import { useArticlesStore } from "~/stores/articles";
import { useSectionPriority } from "~/composables/useSectionPriority";
import { ARTICLE_FALLBACK_IMAGE, resolveArticleImage } from "~/utils/articles";
import { formatPersianDate } from "~/utils/format";

const articlesStore = useArticlesStore();
const sectionRef = ref<HTMLElement | null>(null);

const { status } = useSectionPriority(
  sectionRef,
  async () => {
    if (!articlesStore.articles.length) {
      await articlesStore.fetchPublicArticles();
    }
    return articlesStore.articles;
  },
  { id: "home-journal", initialPriority: 2, rootMargin: "300px" },
);

const latestArticles = computed(() => articlesStore.articles.slice(0, 3));
const isLoading = computed(() => (status.value === "idle" || status.value === "loading") && !articlesStore.articles.length);
const shouldRender = computed(() => isLoading.value || (status.value === "ready" && !articlesStore.listError && latestArticles.value.length > 0));
</script>

<template>
  <div ref="sectionRef">
    <section v-if="shouldRender" class="page-container py-6 sm:py-10" aria-labelledby="journal-heading">
      <div v-reveal class="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p class="text-xs font-bold text-brand-600">خواندنی‌های مزین‌شاپ</p>
          <h2 id="journal-heading" class="section-title mt-1 border-s-4 border-brand-400 ps-3 text-stone-800">
            مجله و راهنمای دکوراسیون
          </h2>
        </div>

        <NuxtLink
          to="/articles"
          class="link-underline inline-flex min-h-11 items-center gap-1.5 text-sm font-bold text-brand-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
          <span>همه مقالات</span>
          <v-icon icon="mdi-arrow-left" size="18" aria-hidden="true" />
        </NuxtLink>
      </div>

      <!-- Loading skeleton -->
      <div v-if="isLoading" class="grid grid-cols-1 gap-5 md:grid-cols-3" aria-busy="true" aria-label="در حال بارگذاری مقالات">
        <div
          v-for="n in 3"
          :key="n"
          class="flex flex-col overflow-hidden rounded-[20px] border border-brand-200/70 bg-[#fff] shadow-resting">
          <div class="aspect-[16/10] animate-pulse bg-brand-100/80 motion-reduce:animate-none"></div>
          <div class="flex flex-col gap-2.5 p-4 sm:p-5">
            <div class="h-3.5 w-24 animate-pulse rounded bg-brand-100/80 motion-reduce:animate-none"></div>
            <div class="h-5 w-4/5 animate-pulse rounded bg-brand-100/80 motion-reduce:animate-none"></div>
            <div class="h-4 w-full animate-pulse rounded bg-brand-100/80 motion-reduce:animate-none"></div>
          </div>
        </div>
      </div>

      <!-- Real Articles Grid -->
      <div v-else class="grid grid-cols-1 gap-5 md:grid-cols-3">
        <NuxtLink
          v-for="(article, idx) in latestArticles"
          :key="article.id"
          v-reveal="{ delay: idx * 60 }"
          :to="`/articles/${article.slug}`"
          class="group press-scale flex h-full flex-col overflow-hidden rounded-[20px] border border-brand-200/70 bg-[#fff] shadow-resting transition-[transform,border-color,box-shadow] duration-[var(--dur-base)] ease-[var(--ease-editorial)] hover:-translate-y-1 hover:border-brand-400 hover:shadow-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none motion-reduce:hover:translate-y-0">
          <div class="p-2 pb-0">
            <UiSmartImage
              :src="resolveArticleImage(article.image_url)"
              :alt="article.image_alt || article.title"
              :fallback="ARTICLE_FALLBACK_IMAGE"
              aspect-class="aspect-[16/10]"
              rounded-class="rounded-[14px]"
              priority="auto"
              class="w-full"
              img-class="transition-transform duration-[var(--dur-slow)] ease-[var(--ease-editorial)] group-hover:scale-[1.05] motion-reduce:transition-none motion-reduce:group-hover:scale-100" />
          </div>

          <div class="flex flex-1 flex-col p-4 sm:p-5">
            <time
              v-if="article.created_at"
              :datetime="article.created_at"
              class="text-xs font-medium text-stone-500">
              {{ formatPersianDate(article.created_at) }}
            </time>

            <h3 class="mt-2 line-clamp-2 text-base font-black leading-heading text-stone-900 transition-colors group-hover:text-brand-700">
              {{ article.title }}
            </h3>

            <p v-if="article.excerpt" class="mt-2 line-clamp-2 text-xs leading-6 text-stone-600 sm:text-sm">
              {{ article.excerpt }}
            </p>

            <div class="mt-auto flex items-center gap-1.5 border-t border-brand-100 pt-3 text-xs font-bold text-brand-700 sm:text-sm">
              <span>ادامه مطلب</span>
              <v-icon
                icon="mdi-arrow-left"
                size="16"
                aria-hidden="true"
                class="transition-transform duration-[var(--dur-fast)] group-hover:-translate-x-1 motion-reduce:transition-none" />
            </div>
          </div>
        </NuxtLink>
      </div>
    </section>
  </div>
</template>
