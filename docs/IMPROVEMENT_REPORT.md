# TRACES 2027 — Audit & Improvement Report

**Date:** 2026-12-08  
**Baseline Audit:** [AUDIT.md](file:///c:/Users/ELCOT/Downloads/traces%20web/docs/AUDIT.md)  
**Verified Build:** Next.js `16.5.1` (`next build --webpack` + `next start` production)

---

## 1. Before / After Lighthouse Mobile Scores (`http://127.0.0.1:3123/`)

Measured via `lighthouse` CLI against production `next start` (`formFactor: mobile`, throttled 4x CPU / slow 4G):

| Category / Metric | Before (Initial Audit Pass) | After (Final Verified Build) | Target |
| --- | --- | --- | --- |
| **Performance** | `82` | **`93`** | `>= 90` |
| **Accessibility** | `100` | **`100`** | `>= 90` |
| **Best Practices** | `96` | **`100`** | `>= 90` |
| **SEO** | `100` | **`100`** | `>= 90` |
| **First Contentful Paint (FCP)** | `1.2 s` (`1192 ms`) | **`1.0 s`** (`986.5 ms`) | — |
| **Largest Contentful Paint (LCP)** | `1.2 s` (`1192 ms`) | **`1.0 s`** (`986.5 ms`) | `< 2.5 s` |
| **Cumulative Layout Shift (CLS)** | `0.0` (after preload change briefly `0.123`) | **`0`** (`0.0`) | `< 0.05` |
| **Total Blocking Time (TBT)** | `760 ms` | **`320 ms`** | — |
| **Speed Index** | `1.8 s` | **`1.0 s`** (`986.5 ms`) | — |
| **Home First-Load JS (gzipped)** | Included `framer-motion` + sync `qrcode` | **`199.8 KB gz`** (`161.1 KB gz` modern excl. `noModule` polyfills) | `<= 200 KB gz` |

---

## 2. What Changed (By Audit Finding & Requirement A–J)

### A. Viewport & Zoom
- Added explicit `export const viewport: Viewport` (`width: "device-width"`, `initialScale: 1`, `themeColor: "#FBF9F4"`) in `src/app/layout.tsx` with no `maximumScale` or `userScalable`.
- Fixed grid `min-w-0`, `max-w-full`, `break-words`, and header flex wrapping across `src/app/page.tsx`, `src/components/ui/Card.tsx`, `src/components/ui/QRCard.tsx`, `src/components/ui/Countdown.tsx`, `src/components/ui/Accordion.tsx`, `src/components/ui/Ribbon.tsx`, `src/components/graphics/BrushStroke.tsx`, `src/components/layout/SiteHeader.tsx`, and `src/components/layout/SiteFooter.tsx` so `200%` text zoom at both `375px` and `1440px` produces zero horizontal overflow.

### B. Share Previews, SSR Content & SEO
- Removed root `src/app/loading.tsx` full-page skeleton wrapper that previously caused SSR HTML (`curl`) to emit `<template id="B:0">` skeletons in `<main>` instead of actual page content. Verified via `curl` / HTTP request without JS that `/` directly renders `"A National Level Cultural Fest"` in `<main>`.
- Added `buildPageMetadata` in `src/lib/seo.ts` and wired unique `title`, `description`, `alternates.canonical`, `openGraph`, and `twitter` (`summary_large_image`) metadata to every route.
- Generated `1200×630` PNG social preview cards via `next/og` (`src/lib/ogImage.tsx`, `src/app/opengraph-image.tsx`, `src/app/twitter-image.tsx`) plus dynamic per-category and per-event variants (`src/app/events/[slug]/opengraph-image.tsx`, `src/app/events/[slug]/twitter-image.tsx`).
- Verified JSON-LD `Organization` (`ContactPoint` telephone `+919003214100`, email, `sameAs` Instagram) and `Festival` / `Event` schemas, `robots.txt`, and `sitemap.xml`.

### C. Icons & Web Manifest
- Generated `public/favicon.svg` (handprint glyph inside signature triangle), `public/favicon-16x16.png`, `public/favicon-32x32.png`, `public/favicon.ico`, `public/apple-touch-icon.png` (`180×180`), `public/icons/icon-192.png`, `public/icons/icon-512.png`, `public/icons/icon-512-maskable.png`, and `public/manifest.webmanifest`, and linked them in `src/app/layout.tsx`.

### D & E. First Paint, Loading UX & Preload
- Added inline critical CSS (`<style nonce={nonce}>html,body{background-color:#FBF9F4;color:#141A3C;}</style>`) in `src/app/layout.tsx` to eliminate dark/white flash before external stylesheets apply.
- Built `RouteProgressBar` (`src/components/layout/RouteProgressBar.tsx`) rendering `--gradient-festival` only if navigation exceeds `150ms`, and `HandprintLoader` (`src/components/ui/HandprintLoader.tsx`) appearing only if navigation exceeds `500ms` (`role="status"`, `aria-live="polite"`, `prefers-reduced-motion` aware, never hiding SSR content).
- Added `HeroIntro` (`src/components/home/HeroIntro.tsx`) timed to `document.fonts.ready` without gating initial visibility.
- Restricted font preloading (`preload: true`) to only the two critical families (`Bricolage_Grotesque` and `Plus_Jakarta_Sans`), setting `preload: false` on secondary fonts and `display: "optional"` to guarantee `CLS = 0`.

### F. Performance & Bundle Hygiene
- Removed unused dependencies (`react-hook-form`, `@hookform/resolvers`, `framer-motion`) from `package.json`, converted `FolkBorder.tsx` and `TracesWordmark.tsx` to Server Components, code-split `qrcode` in `QRCard.tsx`, and pre-rendered Home QR data URLs on the server (`src/app/page.tsx`).
- Gated `<Analytics />` in `src/app/layout.tsx` to `process.env.VERCEL === "1"` so local/CI production runs avoid 404 console errors on `/_vercel/insights/script.js`.
- Added `@next/bundle-analyzer` (`npm run analyze` via `scripts/analyze.mjs`) and `lighthouserc.json`.

### G, H, I, J. Correctness, Maintenance, Security & Contact Verification
- Enforced `MAINTENANCE_MODE` in `src/app/layout.tsx` via `MaintenanceScreen` (`src/components/layout/MaintenanceScreen.tsx`).
- Restored strict per-request cryptographic nonce CSP (`'nonce-...' 'strict-dynamic'`, no `'unsafe-inline'` in `script-src`) in `src/proxy.ts` paired with `await headers()` in `RootLayout` and `nonce` attributes on inline `<style>` and `JsonLd`.
- Added unit tests for exact IST/UTC deadline boundaries, `MAINTENANCE_MODE`, mocked-clock `<Countdown />` (`before`, `during`, `after` 23 Jan 2027), and delayed `HandprintLoader`, plus Playwright audit tests (`tests/e2e/audit.spec.ts`) verifying non-JS SSR, 200% zoom, non-IST timezone (`America/New_York`), `tel:`/`mailto:`/Instagram links at `375px` and `1440px`, hidden WhatsApp state, and 4-breakpoint screenshots (`docs/screens/audit/`).

---

## 3. Still Open / Owner Confirmation Items

1. Remaining items in `OWNER_TODO.md`: official PNG/SVG institution & accreditation logos in `public/brand/`, accreditation verification (`verified: false`), WhatsApp confirmation for `+91 90032 14100`, sponsors/gallery/campus map coordinates, and Phase B/C/D features (in-house registration/QR pass/payment flows, live scoreboards, Tamil i18n, PWA offline caching).
2. Notice: `next.config.ts` keeps `images: { formats: ["image/avif", "image/webp"] }`. When `galleryData` or `sponsorsData` photos are populated in later phases, use `next/image` with `placeholder="blur"` for local/static photos.
3. On Vercel deployment (`https://traces-2027.vercel.app`), set `NEXT_PUBLIC_SITE_URL` to the production domain and review Vercel `ssoProtection` settings before public launch.
