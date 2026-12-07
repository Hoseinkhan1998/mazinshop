import { describe, it, expect } from "vitest";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";

const require = createRequire(import.meta.url);
const postcss = require("postcss");
const layerPlugin = require("../build/postcss-vuetify-layer.cjs");

const run = async (css: string, from: string) => (await postcss([layerPlugin()]).process(css, { from })).css.replace(/\s+/g, " ").trim();
const VUETIFY = "/app/node_modules/vuetify/lib/components/VBtn/VBtn.css";

describe("postcss-vuetify-layer", () => {
  it("layers normal declarations and leaves !important ones unlayered", async () => {
    const out = await run(".a { color: red; margin: 0 !important } @media (min-width: 1px) { .b { padding: 0 } }", VUETIFY);
    expect(out).toContain("@layer theme, base, vuetify, components, utilities;");
    const [layered, unlayered] = [out.slice(out.indexOf("@layer vuetify {"), out.lastIndexOf(".a")), out.slice(out.lastIndexOf(".a"))];
    expect(layered).toContain("color: red");
    expect(layered).toContain("padding: 0");
    expect(layered).not.toContain("!important");
    expect(unlayered).toContain("margin: 0 !important");
    expect(unlayered).not.toContain("color: red");
  });

  it("does not touch other CSS files", async () => {
    expect(await run(".a { color: red }", "/app/assets/css/main.css")).toBe(".a { color: red }");
  });
});

describe("main.css", () => {
  it("declares the same layer order as the plugin, before Tailwind is imported", () => {
    const css = readFileSync(new URL("../assets/css/main.css", import.meta.url), "utf8");
    const statement = css.indexOf(`@layer ${layerPlugin.LAYER_ORDER};`);
    expect(statement).toBeGreaterThanOrEqual(0);
    expect(statement).toBeLessThan(css.indexOf('@import "tailwindcss"'));
  });
});
