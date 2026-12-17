# MazinShop design foundation

Warm brown / cream identity, Persian, RTL. Everything below is visible on `/dev/ui` (dev only).
Later phases may **add** tokens and components; changing existing ones affects every page.

## Colours
Source: `theme/colors.ts` (Vuetify) and `@theme` in `assets/css/main.css` (Tailwind). `npm test` fails if they drift.

| Token | Hex | Use |
| --- | --- | --- |
| `brand-50` | `#f8f5f1` | page tint, subtle surfaces |
| `brand-100` | `#efe9e1` | hover surfaces, chips |
| `brand-200` | `#dfd3c4` | borders |
| `brand-300` | `#cbb8a0` | strong borders, disabled accents |
| `brand-400` | `#b69a78` | decoration, borders, text on dark only (2.7:1 on white) |
| `brand-500` | `#9a7e5e` | icons and large text only (3.8:1 on white) |
| `brand-600` | `#6d5842` | **primary**: buttons, links, prices (6.7:1) |
| `brand-700` | `#5a4836` | hover / pressed |
| `brand-800` | `#46382a` | headings on tint |
| `brand-900` | `#2f261d` | dark surfaces |

`primary` and `primarymain` are aliases of `brand-600`. Neutrals: Tailwind `stone`.
Semantic: `error` (also sale) `#b91c1c`, `success` `#15803d`, `warning` `#b45309`, `info` `#1d4ed8`. Light theme only.

## Radius, shadow, z-index, layout
| Utility | Value | Use |
| --- | --- | --- |
| `rounded-control` | 8px | buttons, chips |
| `rounded-input` | 12px | inputs, small cards |
| `rounded-card` | 16px | cards |
| `rounded-panel` | 24px | panels, sheets |
| `shadow-resting` / `shadow-hover` / `shadow-overlay` | warm, soft | |

Z-index variables: `--z-fab` 30, `--z-bottom-bar` 40, `--z-header` 50, `--z-overlay` 2400 (Vuetify overlays), `--z-toast` 10000. Use as `z-(--z-header)`.
`--header-height` is the space reserved for the fixed header (`pt-(--header-height)`).
`.page-container`: max-width 80rem, centred, inline padding 16px, 24px from `md`, 32px from `lg`.

## Typography
Sahel, weights **400, 700, 900 only** (`font-medium` renders as 400, `font-semibold` as 700).
- Minimum text size 12px.
- Line height: `leading-body` (1.8) for running text, `leading-heading` (1.4) for headings.
- `.page-title`: 24px, 30px from `lg`. `.section-title`: 20px, 24px from `lg`.

## Breakpoints
`sm` 640, `md` 768, `lg` 1024, `xl` 1280, `2xl` 1536. Tailwind and Vuetify `useDisplay()` use the same numbers.
Vuetify's own CSS classes (`d-md-*`, `v-col md`) keep Vuetify's built-in breakpoints, so do not use them; use Tailwind variants.

## CSS layer order
`theme < base < vuetify < components < utilities`, so a Tailwind utility on a Vuetify component wins without `!`.
- `build/postcss-vuetify-layer.cjs` puts Vuetify's CSS into the `vuetify` layer.
- Vuetify's own utility classes are `!important` and still win over non-important Tailwind classes with the same name (`rounded-lg`, `rounded-xl`, `px-4`, `mt-2`, `text-center`, `bg-white`, `opacity-0` …); write `opacity-[0]` when a variant has to switch it back on. Note that `rounded-xl` therefore means **24px**; use `rounded-input` for 12px.
- Old `!` classes remain and are cleaned up page by page.

## Vuetify defaults
Buttons: 8px radius, normal letter spacing. Text field, select, textarea, combobox: `variant="outlined"`, primary focus colour.

## Components
| Component | Props (default) | Events / slots |
| --- | --- | --- |
| `<UiPriceTag>` | `price: number`, `originalPrice?: number \| null`, `percent?: number` (0), `outOfStock?: boolean`, `size?: "sm" \| "md" \| "lg"` ("md"), `showPercent?: boolean` (true) | no price maths inside |
| `<ProductCard>` | `product: { id, title, image_urls?, product_variants? }`, `categoryName?: string`, `lowStockText?: string`, `recommendation?: boolean` | whole card is one link; uses `getCardPrice`; the optional recommendation label distinguishes search fallback items |
| `<ProductCardSkeleton>` | `withCategory?: boolean` (false) | same dimensions as the card |
| `<UiQuantityStepper>` | `modelValue: number`, `min?` (1), `max?` (∞), `disabled?`, `label?` | `update:modelValue` |
| `<UiEmptyState>` | `title: string`, `icon?` ("mdi-package-variant"), `description?`, `actionLabel?`, `actionTo?` | `action` (when no `actionTo`) |
| `<UiResponsiveDialog>` | `modelValue: boolean`, `title: string`, `maxWidth?` (480), `persistent?`, `closeDisabled?` | `update:modelValue`; slots `default`, `icon`, `actions` |
| `<UiConfirmDialog>` | `modelValue`, `title`, `message`, `confirmLabel?` ("تأیید"), `cancelLabel?` ("انصراف"), `tone?: "danger" \| "warning" \| "primary"`, `loading?` | `confirm`, `cancel`, `update:modelValue` |

Formatting: `utils/format.ts` (`formatNumber`, `formatToman`, `formatPersianDate`). Price maths: `utils/pricing.ts`.

## Rules for every component
- RTL with logical properties: `ms-`, `me-`, `ps-`, `pe-`, `start`, `end`. (Vuetify owns `ms-0…16`, `me-*`, `ps-*`, `pe-*` with the same values.)
- Visible keyboard focus.
- Touch targets at least 44×44px.
- Respect `prefers-reduced-motion` (`motion-reduce:` variants).
