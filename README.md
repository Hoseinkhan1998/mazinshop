# MazinShop (مزین شاپ)

Persian / RTL online shop for home-decor materials. Live: https://mazzinshop.ir (Vercel).

## Stack
- Nuxt 4 (Vue 3, Nitro server routes) + TypeScript
- Vuetify 3 (`vuetify-nuxt-module`) and Tailwind CSS 4, ordered with CSS cascade layers (see `DESIGN.md`)
- Pinia stores, Swiper, Axios, `@nuxt/image`
- Supabase (Postgres, Auth, Storage, RLS)
- Vitest for unit tests

## Local setup
```bash
npm install
cp .env.example .env     # fill in values (see below)
npm run dev              # http://localhost:3000
```

## Environment variables (names + meaning only)
| Variable | Meaning |
| --- | --- |
| `SUPABASE_URL` | Supabase project URL (public) |
| `SUPABASE_KEY` | Key used by the browser Supabase client (public) |
| `SUPABASE_ANON_KEY` | Anon key used server-side for the password grant |
| `SUPABASE_SERVICE_ROLE_KEY` | Service-role key, server only, bypasses RLS |
| `DEV_LOGIN` | `1` on a developer machine enables the dev-only login switch and `/dev/ui`. Never set on Vercel |

## Scripts
- `npm run dev` – dev server
- `npm run build` / `npm run preview` – production build / preview
- `npm test` – unit tests (Vitest)

## Folder structure
- `pages/` – routes (home, products, product page, cart `shoppingcard`, checkout `userInfo`, profile `information`, articles, `admin/*`, `dev/ui`)
- `components/layout/` – header, footer, toast stack
- `components/ui/` – shared building blocks (price, quantity stepper, empty state, dialogs)
- `components/product/` – product card and its skeleton
- `components/admin/`, `components/dev/` – floating admin actions, dev identity switcher
- `components/` (rest) – home sections, admin managers for types/attributes/variants, search
- `layouts/default.vue` – composes the shell and loads shared data
- `assets/css/main.css` – design tokens, fonts and shared classes
- `theme/colors.ts` – brand palette shared by Vuetify and Tailwind
- `build/` – PostCSS plugin that puts Vuetify styles in their own cascade layer
- `stores/` – Pinia stores (`auth`, `cart`, `products`, `types`, `attributes`, `comments`, `articles`)
- `composables/` – toast, global loader, visible types, pricing helpers, dev login
- `utils/` – pricing and Persian formatting helpers
- `middleware/` – `authenticated`, `admin-auth`
- `plugins/` – Supabase client, auth bootstrap
- `server/api/` – Nitro routes (products, search, home discounted, view tracking, `auth/dev-login`)
- `server/utils/` – Supabase admin client, dev-login guard
- `supabase/migrations/` – SQL applied to the live DB (managed outside this app code)
- `tests/` – Vitest unit tests

## Design
Tokens, breakpoints, shared components and their rules are described in [DESIGN.md](DESIGN.md). With `DEV_LOGIN=1`, `/dev/ui` shows every token and component in all states (404 otherwise).

## Database overview (Supabase, public schema)
`profiles` (user data + `role`: `admin` | `user`), `products`, `product_variants` (`price`, `discount_percent`, `discounted_price`, `stock_quantity`, `attributes`), `types`, `attributes`, `type_attributes`, `type_attribute_options`, `cart_items`, `orders`, `order_items`, `addresses`, `favorites`, `comments`, `comment_votes`, `articles`, `product_daily_views`.

## Authentication
SMS/OTP login has been removed. Real customer authentication will be designed later.
- **Production:** no login is exposed; visitors can browse and use a guest (localStorage) cart. `/login` shows a "coming soon" message.
- **Local development:** with `DEV_LOGIN=1` the `/login` page and a floating switcher offer "admin (test)" / "regular user (test)" / guest. The endpoint `POST /api/auth/dev-login` returns 404 unless `NODE_ENV !== 'production'` **and** `DEV_LOGIN=1`. It uses the service-role key to manage two fixed test accounts (`dev-admin@mazinshop.test`, `dev-user@mazinshop.test`).

## Deployment (Vercel)
Set the four Supabase variables in the Vercel project. Do **not** set `DEV_LOGIN`. Database changes (schema, RLS, storage policies) are applied directly in Supabase, not by this repo's build.

## Business information

Contact details, shipping, payment methods and the eNAMAD badge live in `config/business.ts`. Leave unknown values empty: the UI hides them (development shows a list of what is missing in the footer). When the text of a policy page changes, update `POLICY_UPDATED` in `config/sitePages.ts`.
