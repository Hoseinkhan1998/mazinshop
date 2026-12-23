// https://nuxt.com/docs/api/configuration/nuxt-config
import tailwindcss from "@tailwindcss/vite";
import { fileURLToPath } from "node:url";
import { primary } from "./theme/colors";
export default defineNuxtConfig({
  compatibilityDate: "2025-07-15",
  devtools: { enabled: true },
  modules: ["@nuxt/image", "@pinia/nuxt", "vuetify-nuxt-module"],
  css: ["@/assets/css/main.css"],
  app: {
    pageTransition: { name: "page", mode: "out-in" },
    head: {
      htmlAttrs: { lang: "fa", dir: "rtl" },
      title: "مزین شاپ",
      meta: [
        { name: "description", content: "فروشگاه اینترنتی مزین شاپ؛ لوازم و متریال دکوراسیون خانه." },
        { name: "theme-color", content: primary },
        { name: "color-scheme", content: "light" },
        { property: "og:site_name", content: "مزین شاپ" },
        { property: "og:locale", content: "fa_IR" },
        { property: "og:type", content: "website" },
        { property: "og:image", content: "https://mazzinshop.ir/images/hero-default.jpg" },
        { name: "twitter:card", content: "summary_large_image" },
      ],
      link: [{ rel: "preload", as: "font", type: "font/woff", href: "/fonts/Sahel.woff", crossorigin: "" }],
    },
  },
  // puts Vuetify's CSS into a cascade layer below Tailwind utilities
  postcss: {
    plugins: {
      [fileURLToPath(new URL("./build/postcss-vuetify-layer.cjs", import.meta.url))]: {},
    },
  },
  vite: {
    plugins: [tailwindcss()],
  },
  typescript: {
    strict: true,
    shim: false,
  },
  // signed-in and admin pages are decided in the browser; rendering them on the server caused a hydration mismatch for guests
  routeRules: {
    "/userInfo": { ssr: false },
    "/information": { ssr: false },
    "/checkout/**": { ssr: false },
    "/editproduct": { ssr: false },
    "/admin/**": { ssr: false },
    "/api/home/discounted": { headers: { "Cache-Control": "public, max-age=60, s-maxage=120, stale-while-revalidate=300" } },
    "/api/products/most-viewed": { headers: { "Cache-Control": "public, max-age=60, s-maxage=120, stale-while-revalidate=300" } },
    "/api/products/stats": { headers: { "Cache-Control": "public, max-age=60, s-maxage=120, stale-while-revalidate=300" } },
  },
  runtimeConfig: {
    supabaseServiceRole: process.env.SUPABASE_SERVICE_ROLE_KEY,
    supabaseAnonKey: process.env.SUPABASE_ANON_KEY,
    // DEV ONLY: enables /api/auth/dev-login (the route also re-checks NODE_ENV at request time)
    devLoginEnabled: process.env.NODE_ENV !== "production" && process.env.DEV_LOGIN === "1",

    public: {
      supabaseUrl: process.env.SUPABASE_URL,
      supabaseKey: process.env.SUPABASE_KEY,
      // DEV ONLY: shows the dev login buttons / switcher in the UI
      devLoginEnabled: process.env.NODE_ENV !== "production" && process.env.DEV_LOGIN === "1",
    },
  },

  vuetify: {
    vuetifyOptions: "./vuetify.config.ts",
  },
});
