export function getStaggerDelayMs(index: number, stepMs = 60, maxDelayMs = 360): number {
  if (!Number.isFinite(index) || index <= 0) return 0;
  const safeIndex = Math.floor(index);
  const safeStep = Number.isFinite(stepMs) && stepMs > 0 ? stepMs : 0;
  const safeMax = Number.isFinite(maxDelayMs) && maxDelayMs > 0 ? maxDelayMs : 0;
  return Math.min(safeIndex * safeStep, safeMax);
}

export function computeScrollProgress(scrollY: number, scrollHeight: number, innerHeight: number): number {
  if (!Number.isFinite(scrollY) || !Number.isFinite(scrollHeight) || !Number.isFinite(innerHeight)) {
    return 0;
  }
  const maxScroll = scrollHeight - innerHeight;
  if (maxScroll <= 0) return 0;
  const ratio = scrollY / maxScroll;
  return Math.min(1, Math.max(0, ratio));
}
