<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from "vue";
import { IMAGE_RATIOS, computeCropRect, type ImageRatioPreset } from "~/utils/imageRatios";
import { formatNumber } from "~/utils/format";

const props = defineProps<{
  modelValue: boolean;
  file: File | null;
  preset: ImageRatioPreset;
}>();

const emit = defineEmits<{
  "update:modelValue": [value: boolean];
  cropped: [file: File];
  cancel: [];
}>();

const spec = computed(() => IMAGE_RATIOS[props.preset]);

const stageRef = ref<HTMLElement | null>(null);
const previewUrl = ref<string | null>(null);
const imageEl = ref<HTMLImageElement | null>(null);
const naturalWidth = ref(0);
const naturalHeight = ref(0);
const loadError = ref(false);
const exporting = ref(false);

const zoom = ref(1);
const panX = ref(0);
const panY = ref(0);

let dragging = false;
let dragStartClientX = 0;
let dragStartClientY = 0;
let dragStartPanX = 0;
let dragStartPanY = 0;

function revokePreviewUrl() {
  if (previewUrl.value) {
    URL.revokeObjectURL(previewUrl.value);
    previewUrl.value = null;
  }
}

function resetTransform() {
  zoom.value = 1;
  panX.value = 0;
  panY.value = 0;
}

function loadFile(file: File | null) {
  revokePreviewUrl();
  imageEl.value = null;
  naturalWidth.value = 0;
  naturalHeight.value = 0;
  loadError.value = false;
  resetTransform();

  if (!file || !import.meta.client) return;

  const url = URL.createObjectURL(file);
  previewUrl.value = url;

  const img = new Image();
  img.onload = () => {
    if (previewUrl.value !== url) return;
    naturalWidth.value = img.naturalWidth;
    naturalHeight.value = img.naturalHeight;
    imageEl.value = img;
    loadError.value = false;
  };
  img.onerror = () => {
    if (previewUrl.value !== url) return;
    loadError.value = true;
    imageEl.value = null;
  };
  img.src = url;
}

watch(
  () => [props.modelValue, props.file] as const,
  ([open, file]) => {
    if (open && file) {
      loadFile(file);
    } else if (!open) {
      revokePreviewUrl();
    }
  },
  { immediate: true },
);

onBeforeUnmount(() => {
  revokePreviewUrl();
});

const cropRect = computed(() => {
  if (!naturalWidth.value || !naturalHeight.value) return null;
  return computeCropRect(
    naturalWidth.value,
    naturalHeight.value,
    spec.value.ratio,
    zoom.value,
    panX.value,
    panY.value,
  );
});

const imageStyle = computed(() => {
  const rect = cropRect.value;
  if (!rect || !naturalWidth.value || !naturalHeight.value) return {};
  const widthPct = (naturalWidth.value / rect.sw) * 100;
  const heightPct = (naturalHeight.value / rect.sh) * 100;
  const leftPct = -(rect.sx / rect.sw) * 100;
  const topPct = -(rect.sy / rect.sh) * 100;
  return {
    width: `${widthPct}%`,
    height: `${heightPct}%`,
    left: `${leftPct}%`,
    top: `${topPct}%`,
  };
});

function onPointerDown(event: PointerEvent) {
  if (!imageEl.value || !stageRef.value) return;
  dragging = true;
  dragStartClientX = event.clientX;
  dragStartClientY = event.clientY;
  dragStartPanX = panX.value;
  dragStartPanY = panY.value;
  (event.currentTarget as HTMLElement)?.setPointerCapture?.(event.pointerId);
}

function onPointerMove(event: PointerEvent) {
  if (!dragging || !stageRef.value || !cropRect.value) return;
  const stageBounds = stageRef.value.getBoundingClientRect();
  if (!stageBounds.width || !stageBounds.height) return;

  const dx = event.clientX - dragStartClientX;
  const dy = event.clientY - dragStartClientY;

  const maxOffsetX = Math.max(0, naturalWidth.value - cropRect.value.sw);
  const maxOffsetY = Math.max(0, naturalHeight.value - cropRect.value.sh);

  if (maxOffsetX > 0) {
    const srcDeltaX = (-dx / stageBounds.width) * cropRect.value.sw;
    const nextPanX = dragStartPanX + (srcDeltaX / maxOffsetX) * 2;
    panX.value = Math.min(1, Math.max(-1, nextPanX));
  }
  if (maxOffsetY > 0) {
    const srcDeltaY = (-dy / stageBounds.height) * cropRect.value.sh;
    const nextPanY = dragStartPanY + (srcDeltaY / maxOffsetY) * 2;
    panY.value = Math.min(1, Math.max(-1, nextPanY));
  }
}

function onPointerUp(event: PointerEvent) {
  dragging = false;
  (event.currentTarget as HTMLElement)?.releasePointerCapture?.(event.pointerId);
}

function handleCancel() {
  emit("cancel");
  emit("update:modelValue", false);
}

function buildOutputName(originalName: string): string {
  const base = originalName.replace(/\.[^.]+$/, "").trim() || "image";
  return `${base}.jpg`;
}

async function handleConfirm() {
  if (!imageEl.value || !cropRect.value || !props.file || exporting.value) return;
  exporting.value = true;
  try {
    const canvas = document.createElement("canvas");
    canvas.width = spec.value.outputWidth;
    canvas.height = spec.value.outputHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas context unavailable");

    ctx.drawImage(
      imageEl.value,
      cropRect.value.sx,
      cropRect.value.sy,
      cropRect.value.sw,
      cropRect.value.sh,
      0,
      0,
      spec.value.outputWidth,
      spec.value.outputHeight,
    );

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", 0.88),
    );
    if (!blob) throw new Error("Failed to export image blob");

    const croppedFile = new File([blob], buildOutputName(props.file.name), {
      type: "image/jpeg",
      lastModified: Date.now(),
    });
    emit("cropped", croppedFile);
    emit("update:modelValue", false);
  } catch {
    loadError.value = true;
  } finally {
    exporting.value = false;
  }
}
</script>

<template>
  <UiResponsiveDialog
    :model-value="modelValue"
    title="برش و تنظیم کادر تصویر"
    :max-width="560"
    @update:model-value="(val) => { if (!val) handleCancel(); }">
    <div class="flex flex-col gap-4">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <span class="inline-flex items-center rounded-full bg-brand-100 px-3 py-1 text-xs font-bold text-brand-800">
          نسبت قفل‌شده: {{ spec.label }} — {{ formatNumber(spec.outputWidth) }}×{{ formatNumber(spec.outputHeight) }}
        </span>
        <button
          type="button"
          class="inline-flex min-h-11 items-center gap-1 rounded-control px-2.5 text-xs font-bold text-primary hover:bg-brand-100 focus-visible:outline-2 focus-visible:outline-primary"
          @click="resetTransform">
          <v-icon icon="mdi-restore" size="16" aria-hidden="true" />
          بازنشانی
        </button>
      </div>

      <div
        v-if="loadError"
        role="alert"
        class="rounded-card border border-error/30 bg-error/5 p-6 text-center text-sm font-bold text-error">
        بارگذاری این تصویر انجام نشد. لطفاً فایل دیگری انتخاب کنید.
      </div>

      <div
        v-else
        ref="stageRef"
        dir="ltr"
        class="relative mx-auto w-full max-w-md cursor-grab touch-none select-none overflow-hidden rounded-[16px] border-2 border-brand-300 bg-brand-100/80 active:cursor-grabbing"
        :class="spec.aspectClass"
        @pointerdown="onPointerDown"
        @pointermove="onPointerMove"
        @pointerup="onPointerUp"
        @pointercancel="onPointerUp">
        <img
          v-if="previewUrl && naturalWidth > 0"
          :src="previewUrl"
          alt="پیش‌نمایش برش تصویر"
          draggable="false"
          class="pointer-events-none absolute max-w-none select-none"
          :style="imageStyle" />
        <div
          v-else
          class="flex h-full w-full items-center justify-center text-xs font-bold text-stone-500">
          در حال بارگذاری تصویر…
        </div>
        <!-- Subtle rule-of-thirds guides -->
        <div aria-hidden="true" class="pointer-events-none absolute inset-0 border border-[#fff]/40">
          <div class="absolute inset-x-0 top-1/3 border-t border-[#fff]/30"></div>
          <div class="absolute inset-x-0 top-2/3 border-t border-[#fff]/30"></div>
          <div class="absolute inset-y-0 left-1/3 border-l border-[#fff]/30"></div>
          <div class="absolute inset-y-0 left-2/3 border-l border-[#fff]/30"></div>
        </div>
      </div>

      <div v-if="!loadError" class="flex flex-col gap-1.5">
        <div class="flex items-center justify-between text-xs font-bold text-stone-700">
          <label for="crop-zoom-slider">بزرگ‌نمایی</label>
          <span class="tabular-nums">{{ formatNumber(Number(zoom.toFixed(2))) }}×</span>
        </div>
        <input
          id="crop-zoom-slider"
          v-model.number="zoom"
          type="range"
          min="1"
          max="3"
          step="0.05"
          class="h-2 w-full cursor-pointer accent-brand-700" />
        <p class="text-xs text-stone-500">برای جابه‌جایی تصویر، آن را داخل کادر بکشید.</p>
      </div>
    </div>

    <template #actions>
      <v-btn variant="text" height="44" @click="handleCancel">انصراف</v-btn>
      <v-btn
        color="primary"
        variant="flat"
        height="44"
        :loading="exporting"
        :disabled="loadError || !imageEl"
        @click="handleConfirm">
        تأیید و برش تصویر
      </v-btn>
    </template>
  </UiResponsiveDialog>
</template>
