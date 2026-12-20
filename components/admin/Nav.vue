<script setup lang="ts">
import { useRoute } from "vue-router";

const route = useRoute();

const items = [
  { to: "/editproduct", label: "مدیریت محصولات", icon: "mdi-package-variant-closed" },
  { to: "/admin/comments", label: "مدیریت نظرات", icon: "mdi-message-text-outline" },
  { to: "/admin/articles/create", label: "افزودن مقاله", icon: "mdi-file-document-plus-outline" },
];

const isActive = (to: string) => route.path.toLowerCase() === to.toLowerCase();
</script>

<template>
  <nav aria-label="ناوبری پنل مدیریت" class="mb-6 flex flex-wrap items-center gap-2 border-b border-brand-200 pb-4">
    <NuxtLink
      v-for="item in items"
      :key="item.to"
      :to="item.to"
      :aria-current="isActive(item.to) ? 'page' : undefined"
      class="inline-flex min-h-11 items-center gap-2 rounded-full border px-4 text-xs font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:text-sm motion-reduce:transition-none"
      :class="
        isActive(item.to)
          ? 'border-primary bg-primary text-[#fff] shadow-resting'
          : 'border-brand-200 bg-[#fff] text-stone-700 hover:border-brand-400 hover:bg-brand-50 hover:text-brand-800'
      ">
      <v-icon :icon="item.icon" size="18" aria-hidden="true" />
      <span>{{ item.label }}</span>
    </NuxtLink>
  </nav>
</template>
