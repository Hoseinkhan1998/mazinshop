import { describe, it, expect } from "vitest";
import { computeScrollProgress, getStaggerDelayMs } from "~/utils/motion";

describe("motion helpers", () => {
  describe("getStaggerDelayMs", () => {
    it("computes stagger delay and caps at maxDelayMs", () => {
      expect(getStaggerDelayMs(0)).toBe(0);
      expect(getStaggerDelayMs(1)).toBe(60);
      expect(getStaggerDelayMs(3)).toBe(180);
      expect(getStaggerDelayMs(6)).toBe(360);
      expect(getStaggerDelayMs(12)).toBe(360);
    });

    it("handles negative, fractional, and non-finite inputs safely", () => {
      expect(getStaggerDelayMs(-3)).toBe(0);
      expect(getStaggerDelayMs(2.9)).toBe(120);
      expect(getStaggerDelayMs(Number.NaN)).toBe(0);
      expect(getStaggerDelayMs(Number.POSITIVE_INFINITY)).toBe(0);
      expect(getStaggerDelayMs(4, 50, 150)).toBe(150);
      expect(getStaggerDelayMs(2, -10, 100)).toBe(0);
    });
  });

  describe("computeScrollProgress", () => {
    it("returns clamped 0..1 scroll ratio", () => {
      expect(computeScrollProgress(0, 2000, 800)).toBe(0);
      expect(computeScrollProgress(600, 2000, 800)).toBe(0.5);
      expect(computeScrollProgress(1200, 2000, 800)).toBe(1);
      expect(computeScrollProgress(-100, 2000, 800)).toBe(0);
      expect(computeScrollProgress(5000, 2000, 800)).toBe(1);
    });

    it("returns 0 when page has zero or negative scrollable height or invalid numbers", () => {
      expect(computeScrollProgress(0, 800, 800)).toBe(0);
      expect(computeScrollProgress(100, 600, 800)).toBe(0);
      expect(computeScrollProgress(Number.NaN, 2000, 800)).toBe(0);
      expect(computeScrollProgress(100, Number.POSITIVE_INFINITY, 800)).toBe(0);
    });
  });
});
