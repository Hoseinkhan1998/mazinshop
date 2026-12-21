// Single source of truth for locked storefront & admin upload image aspect ratios.
// Pure module (no Nuxt imports) so crop geometry is unit-testable.

export const IMAGE_RATIOS = {
  product: { ratio: 1, aspectClass: "aspect-square", label: "۱:۱ (مربع)", outputWidth: 1080, outputHeight: 1080 },
  category: { ratio: 1, aspectClass: "aspect-square", label: "۱:۱ (مربع)", outputWidth: 800, outputHeight: 800 },
  article: { ratio: 16 / 10, aspectClass: "aspect-[16/10]", label: "۱۶:۱۰", outputWidth: 1280, outputHeight: 800 },
} as const;

export type ImageRatioPreset = keyof typeof IMAGE_RATIOS;

export interface CropRect {
  sx: number;
  sy: number;
  sw: number;
  sh: number;
}

/**
 * Computes a source rectangle inside (srcWidth x srcHeight) matching targetRatio,
 * scaled by zoom (>= 1) and shifted by normalized panX/panY in [-1, 1], clamped
 * strictly inside the source bounds so the cropped canvas never has blank edges.
 */
export function computeCropRect(
  srcWidth: number,
  srcHeight: number,
  targetRatio: number,
  zoom: number = 1,
  panX: number = 0,
  panY: number = 0,
): CropRect {
  const safeW = Number.isFinite(srcWidth) && srcWidth > 0 ? srcWidth : 1;
  const safeH = Number.isFinite(srcHeight) && srcHeight > 0 ? srcHeight : 1;
  const safeRatio = Number.isFinite(targetRatio) && targetRatio > 0 ? targetRatio : 1;
  const safeZoom = Number.isFinite(zoom) ? Math.min(3, Math.max(1, zoom)) : 1;
  const safePanX = Number.isFinite(panX) ? Math.min(1, Math.max(-1, panX)) : 0;
  const safePanY = Number.isFinite(panY) ? Math.min(1, Math.max(-1, panY)) : 0;

  const srcRatio = safeW / safeH;
  let baseW: number;
  let baseH: number;

  if (srcRatio > safeRatio) {
    // Source is wider than target: crop horizontally
    baseH = safeH;
    baseW = safeH * safeRatio;
  } else {
    // Source is taller (or equal): crop vertically
    baseW = safeW;
    baseH = safeW / safeRatio;
  }

  const sw = baseW / safeZoom;
  const sh = baseH / safeZoom;

  const maxOffsetX = Math.max(0, safeW - sw);
  const maxOffsetY = Math.max(0, safeH - sh);

  const sx = Math.min(maxOffsetX, Math.max(0, maxOffsetX * (0.5 + safePanX * 0.5)));
  const sy = Math.min(maxOffsetY, Math.max(0, maxOffsetY * (0.5 + safePanY * 0.5)));

  return { sx, sy, sw, sh };
}
