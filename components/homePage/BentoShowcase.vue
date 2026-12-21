<template>
  <section class="page-container py-6 sm:py-10" aria-label="پیشنهادهای چیدمان و الهام">
    <div v-reveal class="mb-6 flex items-end justify-between gap-3">
      <div>
        <p class="text-xs font-bold text-brand-600">الهام برای چیدمان</p>
        <h2 class="section-title mt-1 border-s-4 border-brand-400 ps-3 text-stone-800">
          ایده‌هایی برای فضای زندگی و کار
        </h2>
      </div>
    </div>

    <div class="grid grid-cols-1 gap-4 sm:gap-5 md:grid-cols-12">
      <!-- Tile 1: Tall featured -->
      <article
        v-reveal="{ delay: 0 }"
        class="group relative flex min-h-[320px] flex-col justify-end overflow-hidden rounded-[24px] shadow-resting md:col-span-7 md:row-span-2 md:min-h-[460px]">
        <UiSmartImage
          src="/images/promo-home.jpg"
          alt="قفسه چوبی با گلدان و وسایل تزیینی در خانه"
          fallback="/images/type-default.jpg"
          priority="auto"
          class="absolute inset-0 h-full w-full"
          img-class="transition-transform duration-[var(--dur-slow)] ease-[var(--ease-editorial)] group-hover:scale-[1.05] motion-reduce:transition-none motion-reduce:group-hover:scale-100" />
        <div
          aria-hidden="true"
          class="absolute inset-0 bg-gradient-to-t from-brand-900/95 via-brand-900/55 to-brand-900/15"></div>

        <div class="relative z-10 p-6 sm:p-8 lg:p-10">
          <span class="inline-flex items-center rounded-full border border-[#fff]/25 bg-brand-900/45 px-3 py-1 text-xs font-bold text-brand-100 backdrop-blur-sm">
            #دکوراسیون_منزل
          </span>
          <h3 class="mt-3 max-w-md text-2xl font-black leading-heading text-[#fff] sm:text-3xl">
            روح زندگی در جزئیات طراحی داخلی خانه
          </h3>
          <NuxtLink
            to="/products"
            class="press-scale mt-5 inline-flex h-11 items-center gap-2 rounded-full bg-[#fff] px-5 text-sm font-bold text-brand-900 shadow-resting transition-colors hover:bg-brand-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#fff] motion-reduce:transition-none">
            <span>مشاهده محصولات</span>
            <v-icon icon="mdi-arrow-left" size="18" aria-hidden="true" />
          </NuxtLink>
        </div>
      </article>

      <!-- Tile 2: Wide workspace accent -->
      <article
        v-reveal="{ delay: 60 }"
        class="group relative flex min-h-[220px] flex-col justify-end overflow-hidden rounded-[24px] shadow-resting md:col-span-5">
        <UiSmartImage
          src="/images/promo-workspace.jpg"
          alt="گلدان‌های رومیزی روی قفسه دفتر کار"
          fallback="/images/type-default.jpg"
          priority="auto"
          class="absolute inset-0 h-full w-full"
          img-class="transition-transform duration-[var(--dur-slow)] ease-[var(--ease-editorial)] group-hover:scale-[1.05] motion-reduce:transition-none motion-reduce:group-hover:scale-100" />
        <div
          aria-hidden="true"
          class="absolute inset-0 bg-gradient-to-t from-brand-900/95 via-brand-900/55 to-brand-900/15"></div>

        <div class="relative z-10 p-5 sm:p-6">
          <span class="inline-flex items-center rounded-full border border-[#fff]/25 bg-brand-900/45 px-3 py-1 text-xs font-bold text-brand-100 backdrop-blur-sm">
            #فضای_کاری
          </span>
          <h3 class="mt-2.5 text-xl font-black leading-heading text-[#fff] sm:text-2xl">
            دفتر کار خود را حرفه‌ای و آرام بچینید
          </h3>
          <NuxtLink
            to="/products"
            class="press-scale mt-4 inline-flex h-11 items-center gap-2 rounded-full bg-[#fff] px-5 text-sm font-bold text-brand-900 shadow-resting transition-colors hover:bg-brand-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#fff] motion-reduce:transition-none">
            <span>کاوش محصولات</span>
            <v-icon icon="mdi-arrow-left" size="18" aria-hidden="true" />
          </NuxtLink>
        </div>
      </article>

      <!-- Tile 3: Split compact cards -->
      <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 md:col-span-5">
        <!-- Sub-tile A: Dark editorial discount card -->
        <NuxtLink
          v-reveal="{ delay: 120 }"
          to="/products?discounted=1"
          class="group press-scale flex min-h-[190px] flex-col justify-between rounded-[24px] bg-brand-900 p-5 text-brand-50 shadow-resting transition-[transform,box-shadow] duration-[var(--dur-base)] ease-[var(--ease-editorial)] hover:-translate-y-0.5 hover:shadow-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none motion-reduce:hover:translate-y-0">
          <div class="flex items-center justify-between gap-2">
            <span class="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#fff]/12 text-brand-200">
              <v-icon icon="mdi-tag-outline" size="20" aria-hidden="true" />
            </span>
            <v-icon
              icon="mdi-arrow-left"
              size="18"
              aria-hidden="true"
              class="text-brand-300 transition-transform duration-[var(--dur-fast)] group-hover:-translate-x-1 motion-reduce:transition-none" />
          </div>
          <div>
            <h3 class="text-lg font-black leading-heading text-[#fff]">پیشنهادهای تخفیف‌دار</h3>
            <p class="mt-1 text-xs leading-5 text-brand-200">منتخب کالاهای دارای تخفیف فعال</p>
          </div>
        </NuxtLink>

        <!-- Sub-tile B: Warm sand journal card -->
        <NuxtLink
          v-reveal="{ delay: 180 }"
          to="/articles"
          class="group press-scale relative flex min-h-[190px] flex-col justify-between overflow-hidden rounded-[24px] border border-brand-200 bg-brand-100 p-5 text-brand-900 shadow-resting transition-[transform,box-shadow,border-color] duration-[var(--dur-base)] ease-[var(--ease-editorial)] hover:-translate-y-0.5 hover:border-brand-400 hover:shadow-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none motion-reduce:hover:translate-y-0">
          <UiSmartImage
            src="/images/hero-default.jpg"
            alt=""
            aria-hidden="true"
            fallback="/images/type-default.jpg"
            priority="low"
            class="absolute inset-0 h-full w-full opacity-20 transition-transform duration-[var(--dur-slow)] ease-[var(--ease-editorial)] group-hover:scale-[1.06] motion-reduce:transition-none motion-reduce:group-hover:scale-100" />
          <div aria-hidden="true" class="absolute inset-0 bg-gradient-to-t from-brand-100/95 via-brand-100/80 to-brand-100/70"></div>

          <div class="relative z-10 flex items-center justify-between gap-2">
            <span class="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#fff]/90 text-brand-700 shadow-resting">
              <v-icon icon="mdi-book-open-page-variant-outline" size="20" aria-hidden="true" />
            </span>
            <v-icon
              icon="mdi-arrow-left"
              size="18"
              aria-hidden="true"
              class="text-brand-700 transition-transform duration-[var(--dur-fast)] group-hover:-translate-x-1 motion-reduce:transition-none" />
          </div>
          <div class="relative z-10">
            <h3 class="text-lg font-black leading-heading text-brand-900">راهنمای انتخاب و مجله</h3>
            <p class="mt-1 text-xs leading-5 text-brand-800/85">نکات کاربردی برای چیدمان خانه</p>
          </div>
        </NuxtLink>
      </div>
    </div>
  </section>
</template>
