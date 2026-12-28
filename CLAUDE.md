# Toopay

PPOB website (pulsa, paket data, token & tagihan PLN, BPJS, PDAM, internet, e-wallet, voucher game) for Indonesian users, mostly on mobile, many of them first-time buyers who worry about scams. Guest checkout is the core flow: no account needed to buy.

Read `AGENTS.md` too: this is Next.js 16 with breaking changes. Check `node_modules/next/dist/docs/` before using a Next API you have not verified in this repo.

## Commands

| Task | Command |
|---|---|
| Dev server | `npm run dev` |
| Lint | `npm run lint` |
| Type check | `npm run typecheck` |
| Unit tests | `npm test` (Vitest, `lib/**/*.test.ts`, `scripts/**/*.test.ts`) |
| E2E tests | `npm run test:e2e` (Playwright, installed Chrome, 390px + 1280px; needs `next dev`, reuses a running one) |
| Production build | `npm run build` |
| Placeholder scan | `npm run check:placeholders` after a build (report); `-- --strict` fails on findings |

Quality gate after every phase: lint, typecheck, test, test:e2e and build must all pass. Check the homepage at 390px, 768px and 1280px.

Performance budget for the homepage (Lighthouse mobile, production build): Performance ≥ 90, TBT < 300 ms. Below-the-fold interactive parts load through `next/dynamic` wrappers (`*-lazy.tsx`); a client component imported by a server component lands in the route bundle even when it does not render. Phase 3 work is listed in `docs/backlog.md`.

## Conventions

- **Language:** all user-facing copy in Bahasa Indonesia. Code, comments and commit messages in English.
- **Layout:** App Router at the repo root (`app/`, `components/`, `lib/`, `data/`). There is no `src/` folder. Import alias `@/*`.
- **Cache Components is on** (`cacheComponents` + `partialPrefetching` in `next.config.ts`):
  - Anything reading `searchParams`, `params` at request time, `cookies()` or `headers()` goes inside `<Suspense>`.
  - `Date`, `Math.random()` and `crypto.randomUUID()` in server components need `'use cache'` or `await connection()`. See `components/layout/copyright-year.tsx`.
- **Server-only code:** everything under `lib/ppob/` imports `server-only`. Provider calls happen only in Route Handlers and server components. Never import a provider into a client component.
- **Validation:** full zod schemas live in `lib/validations.ts` (API routes, server only in practice). Client forms use the `zod/mini` mirrors in `lib/forms.ts` with react-hook-form + `@hookform/resolvers/zod`; never import `zod` or `lib/validations` in a client component. Keep both in step: `lib/forms.test.ts` checks they agree. Shared messages and bill rules are in `lib/bill-rules.ts`. The server always re-validates.
- **Forms:** write `<ClientForm>` (`components/shared/client-form.tsx`), not `<form>`. A plain form submitted before hydration sends a native GET and puts the typed phone or customer number in the URL. Controls a visitor can change before hydration (selects, radios) must not trust state alone: read the DOM at submit (`bill-panel.tsx`) or adopt it on mount (`ewallet-panel.tsx`).
- **UI primitives:** shadcn/ui (Radix) in `components/ui/`. Prefer native elements (`<button>`, `<a href>`, `<input type="radio">`) over custom ARIA. The FAQ uses `<details>` and the desktop nav dropdowns use the Popover API (`popovertarget`), so neither hydrates.
- **Placeholders:** content we do not have yet is written as a bracketed placeholder, for example `[NAMA PT]` or `[PAYMENT_PARTNER]`, and listed in the README. Never invent names, numbers, reviews or certifications.
- **Feature flags** live in `data/site.ts`:
  - `authEnabled` (Daftar/Masuk), `newsletterEnabled` and `promosEnabled` (banner, copy-code button, Promo nav link; read `visiblePromos`) and `gameEnabled` (Voucher Game card, `/produk/game` and its links; `services` in `data/products.ts` is already filtered) default to `false`. Each shows in development only.
  - Footer badges render only when `enabled: true`.
  - Testimonials render in production only when a real review exists.
- **Indexing:** only a production deployment may be indexed (`lib/deployment.ts`: `VERCEL_ENV` or `DEPLOY_ENV` equal to `production`). Anything else gets `Disallow: /` in robots.txt, an `X-Robots-Tag: noindex` header (next.config.ts) and a noindex meta from the root layout. Local production builds are noindex too.
- **Stub pages:** pages not finished yet use `components/layout/stub-page.tsx`, export `robots: { index: false }` and stay out of `app/sitemap.ts`. When a page is finished, add it to `INDEXABLE_ROUTES` in `lib/routes.ts`.
- **Mock provider:** `PPOB_PROVIDER=mock` and `PAYMENT_GATEWAY=mock` are the defaults. While they are active the UI shows "Harga contoh" / "Mode uji" notices, because mock prices are not real prices. Test numbers: ending 0000 not found, 9999 biller outage, 1111 supplier rejects after payment (refund).
- **Orders** (`lib/orders/`):
  - The client sends only `sku` + customer number; price and admin fee are always recomputed on the server, at creation and at confirm. Never trust an amount from the client.
  - No phone or customer number in URLs: pages are keyed by the order UUID (`/checkout/[orderId]`, `/checkout/[orderId]/bayar`, `/transaksi/[orderId]`).
  - Every status change goes through `transition()` in `lib/orders/status.ts`. Payment status changes only server-side (webhook or the dev simulator); clients only poll `GET /api/orders/[id]`.
  - Token/SN appears only on `/transaksi/[orderId]`. Cek-status results are masked.
  - The payment simulator renders only when `NODE_ENV === "development"`; never ship it to production.
  - Store and rate limits are in memory on `globalThis` and marked TEMPORARY.
- **Admin** (`app/admin`, `lib/admin`):
  - Public pages live in `app/(site)` with the site header and footer; `/admin` has its own shell. Clerk is imported only under `app/admin`, `components/admin`, `lib/admin` and `proxy.ts`, never in the root layout.
  - Access = signed in with Clerk **and** a verified primary email in `ADMIN_EMAILS`. Every function in `lib/admin/data.ts` calls `requireAdmin()` itself; server actions go through those functions.
  - Pages receive `AdminOrderRow`/`AdminOrderDetail`, never `Order`: customer numbers masked, no token or SN. Searches are server actions so a phone number never reaches the URL.
- **Legal pages** are templates with `[ISI: ...]` markers, noindex until a lawyer has reviewed them. Never write licence or certification claims that are not real.

## Design tokens

Defined in `app/globals.css` (`:root` + `@theme inline`). Use the Tailwind names, never raw hex in components.

| Token | Value | Use |
|---|---|---|
| `brand` (`--primary`) | `#0560F5` | Actions, selected state, links. White text on it: 5.25:1 |
| `brand-hover` | `#0449C4` | Hover/pressed for brand buttons |
| `brand-soft` | `#EEF4FF` | Selected card tint, service hover tint |
| `ink` (`--foreground`) | `#13233F` | Headings and body text |
| `ink-muted` (`--muted-foreground`) | `#475677` | Secondary text. 6.6:1 or better on every light surface |
| `canvas` | `#F5F7FB` | Page sections that need separation from white |
| `line` (`--border`) | `#E1E6EF` | Card borders, dividers |
| `line-strong` | `#8692A8` | Input borders (3.14:1 non-text contrast) |
| `accent` (yellow) | `#FDDC4A` | Promo and savings only. Text on it is `ink` |
| `success` / `success-soft` | `#0E7A4A` / `#E6F5EC` | Successful transaction |
| `pending` / `pending-soft` | `#A15C07` / `#FFF4DB` | Waiting for payment / processing |
| `danger` / `danger-soft` | `#C3261F` / `#FDECEB` | Failures and form errors only |
| `navy` | `#152647` | Footer background |

- **Type:** Plus Jakarta Sans (`next/font`), a typeface made in Jakarta whose bold weights match the original heavy headings. Headings `font-extrabold` with tight tracking. Body 15–16px.
- **Radius:**
  - cards `rounded-[20px]` (`rounded-card`);
  - inputs and secondary buttons `rounded-xl` (12px);
  - only the primary "Beli Sekarang" button is `rounded-full`.
- **Elevation:** the transaction widget is the only element with a real shadow (`shadow-widget`), because it is the focal point. Other cards use a 1px `line` border.
- **Identity motif:** the receipt ("struk") perforated divider (`.struk-divider`). It appears wherever money is totalled: the widget total, the price table, and receipts.
- **Accent rule:** yellow appears only on promo content. Selected states use brand blue.
- **Motion:** dial MOTION 1, with only state transitions (tab switch, operator chip, skeleton, toast, success check). No scroll-reveal and no looping animation. Everything collapses under `prefers-reduced-motion`.
- **Tap targets:** 44px minimum (`h-11`). Every control has a visible focus ring (`focus-visible:ring-3 ring-brand/40`).

<!-- antislop:start -->
## antislop
For UI, copy, people, mobile layout, code comments, or a pixel clone from a reference, read these installed skill files directly (use these paths even if a same-named global skill exists):
- Core filter, UI, copy, or code comments: `antislop`: `.claude/skills/antislop/SKILL.md`
- UI / visual: `antislop-ui`: `.claude/skills/antislop-ui/SKILL.md`
- Copy & text: `antislop-copywriting`: `.claude/skills/antislop-copywriting/SKILL.md`
- People: `antislop-human`: `.claude/skills/antislop-human/SKILL.md`
- Mobile / responsive: `antislop-layoutmobile`: `.claude/skills/antislop-layoutmobile/SKILL.md`
- Code comments: `antislop-code`: `.claude/skills/antislop-code/SKILL.md`
Before starting UI, web, copy, or code comment work, follow the core's "Two Usage Modes" section in strict order: explicit session instruction first, then global preference, then ask. A session instruction always wins. For a resolved mode, say `antislop active: <mode> (session override).` or `antislop active: <mode> (global preference).` once before presenting findings or making edits, using the actual mode and source. Acknowledging the user's request without naming the source does not replace this notice. For a task with no UI, copy, interface, or comment surface, do not load or apply antislop and do not ask the mode question.
Only an explicit choice of antislop during or after selects a session mode. A request to review, audit, or avoid file edits does not select a mode; read the global preference in that case. Another skill's mode does not select antislop's mode.
If the mode is unresolved, ask during/after and end the response; wait for the answer before any UI review, planning, or concept. For read-only tasks, put the active-mode notice only at the start of the final answer, never in progress messages. For editing tasks, announce before the first edit and omit it from the final answer.
To update antislop later: `npx antislop-ai --update`, or run `npx antislop-ai` and pick Overwrite them.
<!-- antislop:end -->
