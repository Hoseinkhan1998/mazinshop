import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { brand, semantic, primary } from "~/theme/colors";

const css = readFileSync(new URL("../assets/css/main.css", import.meta.url), "utf8");
const themeBlock = css.match(/@theme(?:\s+static)?\s*\{([\s\S]*?)\n\}/)?.[1] ?? "";
const cssColors = Object.fromEntries([...themeBlock.matchAll(/--color-([a-z0-9-]+):\s*(#[0-9a-fA-F]{6});/g)].map((m) => [m[1], m[2]!.toLowerCase()]));

const expected: Record<string, string> = {
  ...Object.fromEntries(Object.entries(brand).map(([step, hex]) => [`brand-${step}`, hex])),
  ...semantic,
  primary,
  primarymain: primary,
};

describe("design tokens", () => {
  it("CSS @theme colours are identical to theme/colors.ts", () => {
    expect(cssColors).toEqual(expected);
  });
});
