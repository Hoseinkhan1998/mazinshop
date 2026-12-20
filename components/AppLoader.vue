<template>
  <div
    role="status"
    aria-live="polite"
    aria-label="در حال بارگذاری مزین شاپ"
    class="flex flex-col items-center justify-center px-4 py-6 text-center">
    <div class="relative">
      <div
        aria-hidden="true"
        class="absolute inset-0 rounded-full bg-brand-300/25 blur-3xl animate-pulse motion-reduce:animate-none"></div>

      <img
        src="/images/logo.png"
        class="relative z-10 h-20 w-auto animate-bounce-slow motion-reduce:animate-none"
        alt="لوگوی مزین شاپ" />

      <div class="mx-auto mt-5 h-1.5 w-24 overflow-hidden rounded-full bg-brand-100">
        <div class="loading-bar h-full rounded-full bg-brand-600 motion-reduce:animate-none"></div>
      </div>
    </div>

    <p class="mt-3 text-xs font-bold text-stone-600 animate-pulse motion-reduce:animate-none">
      در حال آماده‌سازی مزین شاپ...
    </p>
  </div>
</template>

<style scoped>
@keyframes loading {
  0% {
    transform: translateX(-100%);
  }
  100% {
    transform: translateX(100%);
  }
}

.loading-bar {
  width: 100%;
  animation: loading 1.5s infinite linear;
}

.animate-bounce-slow {
  animation: bounce 2s infinite ease-in-out;
}

@keyframes bounce {
  0%,
  100% {
    transform: translateY(0);
  }
  50% {
    transform: translateY(-10px);
  }
}

@media (prefers-reduced-motion: reduce) {
  .loading-bar,
  .animate-bounce-slow {
    animation: none;
  }
}
</style>
