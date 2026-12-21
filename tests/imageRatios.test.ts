import { describe, it, expect } from "vitest";
import { IMAGE_RATIOS, computeCropRect } from "~/utils/imageRatios";

describe("imageRatios & computeCropRect", () => {
  it("defines locked 1:1 product/category and 16:10 article presets", () => {
    expect(IMAGE_RATIOS.product.ratio).toBe(1);
    expect(IMAGE_RATIOS.product.outputWidth).toBe(1080);
    expect(IMAGE_RATIOS.product.outputHeight).toBe(1080);
    expect(IMAGE_RATIOS.category.ratio).toBe(1);
    expect(IMAGE_RATIOS.category.outputWidth).toBe(800);
    expect(IMAGE_RATIOS.article.ratio).toBeCloseTo(16 / 10, 5);
    expect(IMAGE_RATIOS.article.outputWidth).toBe(1280);
    expect(IMAGE_RATIOS.article.outputHeight).toBe(800);
  });

  it("centers square crop cleanly on landscape and portrait sources", () => {
    const land = computeCropRect(1600, 1000, 1, 1, 0, 0);
    expect(land).toEqual({ sx: 300, sy: 0, sw: 1000, sh: 1000 });

    const port = computeCropRect(800, 1200, 1, 1, 0, 0);
    expect(port).toEqual({ sx: 0, sy: 200, sw: 800, sh: 800 });
  });

  it("computes 16:10 crop on a square source cleanly", () => {
    const rect = computeCropRect(1000, 1000, 16 / 10, 1, 0, 0);
    expect(rect.sw).toBeCloseTo(1000, 5);
    expect(rect.sh).toBeCloseTo(625, 5);
    expect(rect.sx).toBeCloseTo(0, 5);
    expect(rect.sy).toBeCloseTo(187.5, 5);
  });

  it("clamps zoom to [1, 3] and pan so crop never leaves source bounds", () => {
    const zoomedOut = computeCropRect(1000, 1000, 1, 0.2, 0, 0);
    expect(zoomedOut).toEqual({ sx: 0, sy: 0, sw: 1000, sh: 1000 });

    const zoomedMax = computeCropRect(1000, 1000, 1, 10, 5, -5);
    expect(zoomedMax.sw).toBeCloseTo(1000 / 3, 5);
    expect(zoomedMax.sh).toBeCloseTo(1000 / 3, 5);
    expect(zoomedMax.sx).toBeCloseTo(1000 - 1000 / 3, 5);
    expect(zoomedMax.sy).toBeCloseTo(0, 5);
  });
});
