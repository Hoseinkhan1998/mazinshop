<script setup lang="ts">
const features = [
  { to: "/returns", icon: "mdi-history", title: "۷ روز کاری مهلت انصراف", text: "شرایط بازگشت کالا را بخوانید" },
  { to: "/shipping", icon: "mdi-truck-outline", title: "شیوه ارسال", text: "هزینه و زمان ارسال پیش از خرید اعلام می‌شود" },
  { to: "/contactus", icon: "mdi-message-text-outline", title: "پاسخ‌گویی و شکایات", text: "راه‌های ارتباط با ما" },
];
</script>

<template>
  <section class="page-container py-6 pb-12 sm:py-10 sm:pb-16" aria-label="اطلاعات خرید و دعوت به کاوش">
    <!-- Truthful 3-column info strip -->
    <div class="grid grid-cols-1 gap-4 md:grid-cols-3 md:gap-5">
      <NuxtLink
        v-for="(feature, idx) in features"
        :key="feature.to"
        v-reveal="{ delay: idx * 60 }"
        :to="feature.to"
        class="group press-scale flex min-h-11 items-center gap-4 rounded-[20px] border border-brand-200/70 bg-brand-50 p-4 shadow-resting transition-[transform,background-color,border-color,box-shadow] duration-[var(--dur-base)] ease-[var(--ease-editorial)] hover:-translate-y-0.5 hover:border-brand-400 hover:bg-[#fff] hover:shadow-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none motion-reduce:hover:translate-y-0">
        <div
          class="flex h-12 w-12 shrink-0 items-center justify-center rounded-input bg-[#fff] text-brand-600 shadow-resting transition-colors duration-[var(--dur-fast)] group-hover:bg-brand-600 group-hover:text-[#fff] motion-reduce:transition-none">
          <v-icon size="24" :icon="feature.icon" aria-hidden="true" />
        </div>
        <div class="min-w-0">
          <h3 class="text-sm font-bold text-stone-900 sm:text-base">{{ feature.title }}</h3>
          <p class="mt-0.5 text-xs leading-5 text-stone-600 sm:text-sm">{{ feature.text }}</p>
        </div>
      </NuxtLink>
    </div>

    <!-- Calm minimalist closing brand CTA panel -->
    <div
      v-reveal="{ delay: 120 }"
      class="relative mt-6 overflow-hidden rounded-[28px] bg-brand-900 p-8 text-brand-50 shadow-overlay sm:mt-8 sm:p-12 lg:p-14">
      <div
        aria-hidden="true"
        class="pointer-events-none absolute -top-24 -left-24 h-64 w-64 rounded-full bg-brand-700/35 blur-3xl"></div>

      <div class="relative z-10 mx-auto max-w-2xl text-center">
        <span class="inline-flex items-center rounded-full border border-[#fff]/20 bg-[#fff]/10 px-3.5 py-1 text-xs font-bold text-brand-100">
          مزین‌شاپ
        </span>

        <h2 class="mt-4 text-2xl font-black leading-heading text-[#fff] sm:text-3xl lg:text-4xl">
          آماده‌اید فضای خانه‌تان را با آرامش تازه‌ای بچینید؟
        </h2>

        <p class="mx-auto mt-4 max-w-xl text-sm leading-body text-brand-100/90 sm:text-base">
          مجموعه کامل لوازم و متریال دکوراسیون را ببینید و پیش از خرید، هر سؤالی داشتید با ما در میان بگذارید.
        </p>

        <div class="mt-7 flex flex-wrap items-center justify-center gap-3">
          <NuxtLink
            to="/products"
            class="press-scale inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#fff] px-7 text-sm font-bold text-brand-900 shadow-resting transition-colors hover:bg-brand-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#fff] sm:w-auto motion-reduce:transition-none">
            <span>مرور همه محصولات</span>
            <v-icon icon="mdi-arrow-left" size="18" aria-hidden="true" />
          </NuxtLink>

          <NuxtLink
            to="/contactus"
            class="press-scale inline-flex h-12 w-full items-center justify-center gap-2 rounded-full border border-[#fff]/35 px-7 text-sm font-bold text-[#fff] transition-colors hover:bg-[#fff]/12 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#fff] sm:w-auto motion-reduce:transition-none">
            <span>تماس با ما</span>
          </NuxtLink>
        </div>
      </div>
    </div>
  </section>
</template>
