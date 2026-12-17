<script setup lang="ts">
import { business, missingBusinessValues } from "~/config/business";
import { companyPages, shoppingPages } from "~/config/sitePages";

const devLoginEnabled = useRuntimeConfig().public.devLoginEnabled === true;
const missing = missingBusinessValues(business);
const hasEnamad = Boolean(business.enamad.link && business.enamad.image);

const columns = [
  { title: "خرید از ما", pages: [{ to: "/products", label: "محصولات" }, ...shoppingPages] },
  { title: business.tradeName, pages: companyPages },
];
</script>

<template>
  <footer class="bg-neutral-900 text-white pt-10 pb-4 relative z-20">
    <div class="page-container">
      <div class="grid grid-cols-2 lg:grid-cols-4 items-start gap-x-4 gap-y-8 sm:gap-x-8 mb-10">
        <div class="col-span-2 lg:col-span-1">
          <div class="flex items-center gap-2 mb-3">
            <img src="/images/logo.png" class="h-10 w-auto brightness-0 invert opacity-80" alt="" />
            <p class="text-lg font-bold">{{ business.tradeName }}</p>
          </div>
          <p class="text-stone-300 text-sm leading-7">فروشگاه اینترنتی لوازم و متریال دکوراسیون خانه.</p>
        </div>

        <nav v-for="column in columns" class="min-w-0 border-t border-white/15 pt-3 lg:border-0 lg:pt-0" :key="column.title" :aria-label="column.title">
          <h2 class="font-bold mb-2">{{ column.title }}</h2>
          <ul class="text-sm text-stone-300">
            <li v-for="page in column.pages" :key="page.to">
              <NuxtLink :to="page.to" class="flex items-center min-h-11 py-1 hover:text-white hover:underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-brand-300">{{ page.label }}</NuxtLink>
            </li>
          </ul>
        </nav>

        <div class="col-span-2 lg:col-span-1 min-w-0 text-sm">
          <h2 class="text-base font-bold mb-2">ارتباط با ما</h2>
          <InfoContactList dark />
        </div>
      </div>

      <div v-if="hasEnamad" class="flex justify-center border-t border-white/10 pt-6 pb-4">
        <InfoEnamadBadge />
      </div>

      <div v-if="devLoginEnabled && missing.length" class="mb-4 rounded-input border border-dashed border-amber-400 p-3 text-xs text-amber-300 leading-6" data-testid="business-missing">
        فقط محیط توسعه — مقادیر خالی در config/business.ts: {{ missing.join("، ") }}
      </div>

      <p class="border-t border-white/10 pt-4 text-center text-xs text-stone-300">تمامی حقوق این وب‌سایت متعلق به {{ business.tradeName }} است.</p>
    </div>
  </footer>
</template>
