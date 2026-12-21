<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from "vue";

interface Props {
  src?: string | null;
  alt: string;
  fallback?: string;
  priority?: "high" | "auto" | "low";
  aspectClass?: string;
  imgClass?: string;
  roundedClass?: string;
  draggable?: boolean;
  grayscale?: boolean;
  fill?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  src: null,
  fallback: "/images/type-default.jpg",
  priority: "auto",
  aspectClass: "",
  imgClass: "",
  roundedClass: "",
  draggable: false,
  grayscale: false,
  fill: false,
});

const imgRef = ref<HTMLImageElement | null>(null);
const loaded = ref(props.priority === "high");
const hasErrored = ref(false);
const fallbackErrored = ref(false);

const resolvedSrc = computed(() => {
  if (hasErrored.value || !props.src) {
    return props.fallback;
  }
  return props.src;
});

const isHighPriority = computed(() => props.priority === "high");

function syncFromDom() {
  const el = imgRef.value;
  if (!el) return;
  if (el.complete) {
    if (el.naturalWidth > 0) {
      loaded.value = true;
    } else if (!hasErrored.value && resolvedSrc.value !== props.fallback) {
      hasErrored.value = true;
    } else {
      loaded.value = true;
    }
  }
}

watch(
  () => props.src,
  () => {
    hasErrored.value = false;
    fallbackErrored.value = false;
    loaded.value = isHighPriority.value;
    void nextTick(syncFromDom);
  }
);

onMounted(() => {
  syncFromDom();
});

function handleLoad() {
  loaded.value = true;
}

function handleError() {
  if (!hasErrored.value && resolvedSrc.value !== props.fallback) {
    hasErrored.value = true;
    return;
  }
  fallbackErrored.value = true;
  loaded.value = true;
}
</script>

<template>
  <div
    class="overflow-hidden bg-brand-100/70"
    :class="[fill ? 'absolute inset-0' : 'relative', aspectClass, roundedClass]">
    <img
      ref="imgRef"
      :src="resolvedSrc"
      :alt="alt"
      :loading="isHighPriority ? 'eager' : 'lazy'"
      :fetchpriority="isHighPriority ? 'high' : priority"
      :decoding="isHighPriority ? 'sync' : 'async'"
      :draggable="draggable"
      class="smart-img h-full w-full object-cover"
      :class="[imgClass, grayscale ? 'grayscale' : '', !isHighPriority && !loaded ? 'smart-img--loading' : 'smart-img--loaded']"
      @load="handleLoad"
      @error="handleError" />
  </div>
</template>

<style scoped>
.smart-img {
  transition:
    opacity 400ms var(--ease-editorial, cubic-bezier(0.22, 1, 0.36, 1)),
    transform 700ms var(--ease-editorial, cubic-bezier(0.22, 1, 0.36, 1)),
    scale 700ms var(--ease-editorial, cubic-bezier(0.22, 1, 0.36, 1));
}
.smart-img--loading {
  opacity: 0;
}
.smart-img--loaded {
  opacity: 1;
}
@media (prefers-reduced-motion: reduce) {
  .smart-img {
    transition: none;
  }
  .smart-img--loading {
    opacity: 1;
  }
}
</style>
