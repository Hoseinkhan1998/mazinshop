// Single source of truth for the brand colours. Vuetify reads this file; the Tailwind `@theme`
// block in assets/css/main.css repeats the same values and tests/theme.test.ts fails if they drift.

export const brand = {
  50: "#f8f5f1", // page tint, subtle surfaces
  100: "#efe9e1", // hover surfaces, chips
  200: "#dfd3c4", // borders
  300: "#cbb8a0", // strong borders, disabled accents
  400: "#b69a78", // sand accent: decoration, borders, text on dark only
  500: "#9a7e5e", // icons and large text only
  600: "#6d5842", // primary: buttons, links, prices
  700: "#5a4836", // hover / pressed
  800: "#46382a", // headings on tint
  900: "#2f261d", // dark surfaces
} as const;

export const semantic = {
  error: "#b91c1c", // also used for sale
  success: "#15803d",
  warning: "#b45309",
  info: "#1d4ed8",
} as const;

export const primary = brand[600];
