# TRACES 2027 — Full Codebase & Production Audit

**Date:** 2026-12-08  
**Scope:** Full-stack inspection of `src/`, `public/`, `next.config.ts`, `package.json`, `.github/workflows/ci.yml`, `tests/`, and production `next start` SSR output (`http://127.0.0.1:3000`).  
**Compliance Baseline:** `src/config/site.ts` (Single Source of Truth), Tailwind v4 design tokens (`src/styles/globals.css`), WCAG 2.1 AA contrast, and Requirements A–J.

---

## Executive Summary

| Check | Baseline Status |
| --- | --- |
| `npm audit` | 0 vulnerabilities (`found 0 vulnerabilities`) |
| Brand & contact hygiene (`scripts/check-hygiene.mjs`) | Passing (all contact surfaces read from `src/config/site.ts`) |
| TypeScript / ESLint / Vitest / Playwright+Axe | Passing (`38` unit tests, `19` e2e tests) |
| Production `curl` (JS disabled) | **Fails** — `<main>` renders skeleton fallback (`B:0`) instead of page content |
| Share previews / OG / Canonical / Manifest / Icons | **Missing** — no `1200×630` `next/og` images, no `canonical`, no `manifest.webmanifest`, no favicons |
| Strict nonce-based CSP (`src/proxy.ts`) | **Degraded** — currently relies on `'unsafe-inline'` in `script-src` |
| Maintenance mode & Performance budgets | **Missing** — `MAINTENANCE_MODE` unused; `react-hook-form` unused; no bundle analyzer / LHCI |

---

## Ranked Findings

### Critical

#### C1. Initial SSR HTML (`curl`) renders skeleton fallback (`loading.tsx`) instead of real page content
- **Files:** `src/app/loading.tsx`, `src/app/layout.tsx`
- **Evidence:** Fetching `http://127.0.0.1:3000` with `curl.exe --noproxy "*" -s http://127.0.0.1:3000` returns `<div id="main-content">...<!--$?--><template id="B:0"></template><main ...><div class="... motion-safe:animate-pulse ...">...` as the immediate HTML inside `<main>`, deferring the actual `<HomePage />` markup (`A National Level Cultural Fest`) into a hidden streaming chunk (`S:0`) swapped in only by client JS.
- **Impact:** Crawlers, WhatsApp/Instagram/X link scrapers, and users with slow or disabled JS receive empty skeletons in `<main>`, degrading LCP and failing Requirement B & D ("never hides server-rendered content").
- **Proposed Fix:** Remove the blocking full-page skeleton fallback from root `src/app/loading.tsx` (or replace it with a non-blocking, delayed >500ms branded HandPrint stamp indicator overlay that never replaces SSR content, paired with a global top navigation progress bar delayed >150ms). Verify via `curl` that full semantic `<main>` HTML renders directly in the initial response without `<template id="B:0">`.

#### C2. Missing `canonical`, Open Graph (`1200×630` via `next/og`), Twitter cards, and `theme-color`
- **Files:** `src/app/layout.tsx`, `src/app/page.tsx`, `src/app/events/page.tsx`, `src/app/events/[slug]/page.tsx`, `src/app/schedule/page.tsx`, `src/app/about/page.tsx`, `src/app/visit/page.tsx`, `src/app/faq/page.tsx`, `src/app/sponsors/page.tsx`, `src/app/gallery/page.tsx`, `src/app/legal/*/page.tsx`
- **Evidence:** `src/app/layout.tsx` exports `metadata` with only `metadataBase`, `title`, and `description`. No route sets `alternates.canonical`, `openGraph`, `twitter`, `themeColor`, or `opengraph-image.tsx` / `twitter-image.tsx`.
- **Impact:** Shared links on WhatsApp, Instagram, and X lack rich `1200×630` preview cards, per-category visual variants, and canonical URLs.
- **Proposed Fix:**
  1. Export `viewport: Viewport` in `src/app/layout.tsx` with `width: "device-width"`, `initialScale: 1`, and `themeColor: "#FBF9F4"` (ivory) — keeping zoom unrestricted (no `maximumScale` / `userScalable`).
  2. Add `alternates.canonical`, `openGraph`, and `twitter` (`summary_large_image`) across `layout.tsx` and every route's `metadata` / `generateMetadata`.
  3. Create `src/app/opengraph-image.tsx` and `src/app/twitter-image.tsx` (`1200×630` via `next/og` `ImageResponse` displaying the TRACES wordmark/handprint, `23 & 24 January 2027`, tagline, and venue), plus per-category/event variants at `src/app/events/[slug]/opengraph-image.tsx` and `twitter-image.tsx`.
  4. Ensure JSON-LD `Organization` (`ContactPoint` telephone `+919003214100`, `email`, `sameAs` Instagram) and `Festival` / `Event` are present in initial SSR HTML.

#### C3. Missing app icons (`favicon.svg`, PNGs, `.ico`, Apple touch icon) and `manifest.webmanifest`
- **Files:** `src/app/`, `public/`
- **Evidence:** Only `public/brand/*.svg` and `public/rulebooks/*.pdf` exist. Neither `src/app/icon.svg`, `src/app/favicon.ico`, `src/app/apple-icon.tsx`/`png`, `src/app/manifest.ts`, nor `public/favicon-*` / `public/manifest.webmanifest` exist.
- **Impact:** Browsers fall back to missing `/favicon.ico` requests; iOS/Android "Add to Home Screen" and PWA metadata lack 180×180, 192×192, 512×512, and maskable icons.
- **Proposed Fix:** Generate `public/favicon.svg` (handprint glyph), `public/favicon-16x16.png`, `public/favicon-32x32.png`, `public/favicon.ico`, `public/apple-touch-icon.png` (180×180), `public/icons/icon-192.png`, `public/icons/icon-512.png`, and `public/icons/icon-512-maskable.png`, plus `public/manifest.webmanifest` (and link via Next.js Metadata `icons` + `manifest: "/manifest.webmanifest"`).

---

### High

#### H1. CSP in `src/proxy.ts` currently uses `'unsafe-inline'` instead of per-request nonces
- **Files:** `src/proxy.ts`, `src/app/layout.tsx`, `src/components/seo/JsonLd.tsx`
- **Evidence:** `src/proxy.ts` line 6 sets `script-src 'self' 'unsafe-inline' ...` instead of `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'`. Earlier in Phase A, `'nonce-...'` broke static pages because `RootLayout` did not read `x-nonce` via `await headers()`.
- **Impact:** Weakens script-injection defense compared to strict nonce-based CSP (Requirement I).
- **Proposed Fix:** Restore per-request cryptographic `nonce` generation + `x-nonce` header in `src/proxy.ts` with `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'`, make `RootLayout` read `(await headers()).get("x-nonce")` (so Next.js stamps the matching `nonce` onto all SSR inline/external scripts automatically), and pass `nonce` to inline `<style>`, `<Analytics>`, and `<JsonLd>` tags. Verify `next start` + `curl` + Playwright have zero CSP violations and full SSR HTML.

#### H2. First-paint critical CSS, delayed navigation progress bar (>150ms), delayed handprint loader (>500ms), and font-ready hero timing
- **Files:** `src/app/layout.tsx`, `src/app/page.tsx`, `src/components/ui/`
- **Evidence:**
  1. `layout.tsx` sets `bg-[var(--bg)]` via external CSS stylesheet without an inline critical `<style>` setting `html, body { background-color: #FBF9F4; color: #141A3C; }` in `<head>`.
  2. No route-transition progress bar in `--gradient-festival` exists.
  3. No delayed (>500ms) accessible handprint stamp loader (`role="status"`, `aria-live="polite"`, reduced-motion safe) exists.
  4. Hero does not leverage `document.fonts.ready` to gently time its intro transition without hiding initial visibility.
- **Proposed Fix:**
  1. Add inline critical `<style>` in `<head>` (with `nonce`) setting `html, body` background to `#FBF9F4` (`--ivory`) and text to `#141A3C` (`--ink`).
  2. Add `<RouteProgressBar />` (`"use client"`) using `--gradient-festival` shown only if client navigation exceeds `150ms`.
  3. Add `<HandprintLoader />` (`"use client"`) + update `loading.tsx` so any loader only becomes visible after `500ms` (`role="status"`, `aria-live="polite"`, `prefers-reduced-motion` aware, never hiding SSR content).
  4. Add subtle hero intro polish hooked to `document.fonts.ready` that never sets `opacity: 0` on initial SSR paint (preserving LCP).

#### H3. `MAINTENANCE_MODE` flag is defined but never enforced
- **Files:** `src/lib/flags.ts`, `src/lib/env.ts`, `src/app/layout.tsx`, `src/proxy.ts`
- **Evidence:** `getFeatureFlags().maintenanceMode` reads `MAINTENANCE_MODE`, but no layout, route, or proxy checks it.
- **Impact:** Flipping `MAINTENANCE_MODE=true` in production has no effect (Requirement H).
- **Proposed Fix:** Check `getFeatureFlags().maintenanceMode` in `RootLayout` (or `src/proxy.ts` + dedicated view) to render a branded, accessible TRACES 2027 maintenance screen (with official helpline contact from `siteConfig`) when `MAINTENANCE_MODE=true`. Add a unit/e2e test covering `MAINTENANCE_MODE`.

#### H4. Missing timezone & UI state tests for deadline and countdown (Requirement G)
- **Files:** `src/config/__tests__/site.test.ts`, `src/components/ui/__tests__/Countdown.test.tsx`, `src/components/ui/Countdown.tsx`
- **Evidence:**
  - `Countdown.test.tsx` tests `2027-01-23T09:00:00+05:30` instead of `siteConfig.dates.startIso` (`2027-01-23T08:30:00+05:30`) and only tests `computeCountdown()` purely, without rendering `<Countdown />` under mocked `Date` (`vi.useFakeTimers()`) for before/during/after `23 Jan 2027` or verifying `"TRACES is live"` in the DOM.
  - Neither `site.test.ts` nor `Countdown.test.tsx` verifies behavior when the runtime timezone is non-IST (e.g., `America/New_York` / `UTC`).
  - No test verifies `"Registrations Closed"` UI rendering after `2027-01-10T23:59:59+05:30`.
- **Proposed Fix:** Add Vitest suites with `vi.useFakeTimers()` testing exact IST boundary timestamps, non-IST `TZ` formatting/offset independence, `"Registrations Closed"` state, and `<Countdown />` DOM rendering (`before`, `during`, `after` `23 Jan 2027`). Also add a Playwright e2e test with `timezoneId: "America/New_York"`!

---

### Medium

#### M1. Unused dependencies and heavy client JS on Home first-load (`framer-motion`, `qrcode`, 5 preloaded fonts)
- **Files:** `package.json`, `src/app/layout.tsx`, `src/components/graphics/FolkBorder.tsx`, `src/components/ui/QRCard.tsx`, `next.config.ts`
- **Evidence:**
  - `react-hook-form` (`7.93.0`) and `@hookform/resolvers` (`7.0.12`) are listed in `dependencies` in `package.json` but imported zero times in `src/`.
  - `.next/static/chunks/` shows large client chunks (`794-*.js` 244 KB, `framework-*.js` 219 KB, `4bd1b696-*.js` 205 KB, `329-*.js` 156 KB, `main-*.js` 133 KB). `FolkBorder.tsx` pulls `framer-motion` into the home page critical path solely for a subtle scroll `y` parallax.
  - All 5 `next/font/google` declarations in `src/app/layout.tsx` default to `preload: true`, generating 5 font preloads instead of preloading only the 2 critical fonts (`Bricolage_Grotesque` and `Plus_Jakarta_Sans`).
  - `next.config.ts` lacks `@next/bundle-analyzer` support, and the repo has no Lighthouse CI (`lighthouserc.json` / CI step) budget enforcement.
- **Proposed Fix:**
  1. Remove unused `react-hook-form` and `@hookform/resolvers` from `package.json` (can be reinstalled cleanly in Phase B when form flows are built).
  2. Set `preload: false` on `Kaushan_Script`, `JetBrains_Mono`, and `Noto_Sans_Tamil` in `src/app/layout.tsx` so only `Bricolage_Grotesque` and `Plus_Jakarta_Sans` are preloaded.
  3. Replace `framer-motion` in `FolkBorder.tsx` with CSS/lightweight native reduced-motion-safe styling (or lazy-loaded scroll enhancement) and dynamic-import heavy client utilities (`qrcode` inside `QRCard.tsx` via `import("qrcode")`) so home First-Load JS shrinks well below `200 KB gz`.
  4. Configure `@next/bundle-analyzer` (via `ANALYZE=true`) and `lighthouserc.json` with budgets (`mobile >= 90` in all 4 categories, `LCP < 2.5s`, `CLS < 0.05`, `INP < 200ms`, `<= 200 KB gz` first-load JS).
  5. Note on canvas trail, QR scanner, and `pdf-lib`: none of those Phase B/C modules exist yet in Phase A; when introduced, they must use `next/dynamic(..., { ssr: false })`.

#### M2. `env.ts` default URLs diverge from `site.ts`
- **Files:** `src/lib/env.ts`, `src/config/site.ts`
- **Evidence:** `src/lib/env.ts` defaults `NEXT_PUBLIC_REGISTRATION_URL` to `https://traces.tce.edu/register-placeholder` and `NEXT_PUBLIC_RULEBOOK_URL` to `https://traces.tce.edu/rulebook-placeholder`, whereas `src/config/site.ts` uses `https://forms.gle/A482mAVn6yXdbnBt6` and `${site}/events`.
- **Proposed Fix:** Align `env.ts` defaults (and `.env.example`) with `site.ts` so `getEnv()` and `siteConfig.urls` share the same canonical defaults.

#### M3. Schedule day-tab click interaction resilience & `/register` prefetch readiness
- **Files:** `src/components/ui/Tabs.tsx`, `src/components/events/EventsExplorerClient.tsx`, `src/app/page.tsx`
- **Evidence:** During the live browser preview on `next start`, the browser agent noted needing keyboard `ArrowRight` on `/schedule` if clicked immediately before hydration completed (likely tied to `C1` Suspense streaming!). Also `next/link` prefetches primary nav routes, while `QRCard` / handprint assets can use preload/prefetch links cleanly.
- **Proposed Fix:** Fixing `C1` eliminates delayed hydration/mismatch on `/schedule` tabs; add explicit verification in Playwright that clicking Day 2 switches tabs cleanly and verify `next/link` prefetching + asset prefetching.

---

### Low

#### L1. Missing explicit E2E tests for viewport/zoom, `curl` SSR check, WhatsApp guard, and contact click targets (`375px` & `1440px`)
- **Files:** `tests/e2e/phaseA.spec.ts`
- **Evidence:** Existing Playwright tests cover axe-core and horizontal overflow, but do not explicitly assert:
  - `<meta name="viewport">` contains `width=device-width, initial-scale=1` without `maximum-scale` or `user-scalable=no`.
  - `200%` text zoom / font-size scaling causes zero clipping or horizontal overflow.
  - `tel:+919003214100`, `mailto:tracescultural@gmail.com`, and `https://www.instagram.com/tracescultural` links are visible, clickable, and properly formatted at `375px` and `1440px`.
  - WhatsApp link is absent when `siteConfig.contact.whatsapp.enabled` is `false`.
  - OG/Twitter meta tags, `canonical`, `theme-color`, `manifest`, and JSON-LD `Organization` + `Festival`/`Event` exist in SSR HTML.
- **Proposed Fix:** Add dedicated assertions to `tests/e2e/phaseA.spec.ts` (or a new `tests/e2e/audit.spec.ts`) covering Requirements A, B, C, D, G, H, and J.

#### L2. Minor `docs/DECISIONS.md` and `OWNER_TODO.md` updates after audit fixes
- **Files:** `docs/DECISIONS.md`, `OWNER_TODO.md`, `CHANGELOG.md`
- **Evidence:** `DECISIONS.md` currently documents static-compatible `'unsafe-inline'` CSP; once restored to strict per-request nonces (`H1`) and full non-streaming SSR (`C1`), documentation should reflect the final architecture.
- **Proposed Fix:** Update `docs/DECISIONS.md`, `OWNER_TODO.md`, `CHANGELOG.md`, and write `/docs/IMPROVEMENT_REPORT.md` upon completing Step 2 & Step 3.
