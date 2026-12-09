# Changelog

## [0.2.1] - 2026-12-08 (Audit & Improvement Pass)
### Added
- Full audit report (`docs/AUDIT.md`) and before/after improvement report (`docs/IMPROVEMENT_REPORT.md`).
- Dynamic `1200×630` `next/og` Open Graph & Twitter preview images (`src/app/opengraph-image.tsx`, `src/app/twitter-image.tsx`, `src/app/events/[slug]/opengraph-image.tsx`, `src/app/events/[slug]/twitter-image.tsx`), canonical URLs, and `theme-color` (`#FBF9F4`).
- Handprint SVG & raster favicons (`favicon.svg`, `16x16`, `32x32`, `.ico`, `apple-touch-icon.png`), PWA icons (`192`, `512`, `512-maskable`), and `public/manifest.webmanifest`.
- Inline critical ivory CSS, delayed `RouteProgressBar` (`>150ms`), delayed `HandprintLoader` (`>500ms`), `HeroIntro` (`document.fonts.ready`), and `MaintenanceScreen` (`MAINTENANCE_MODE`).
- Bundle analyzer (`npm run analyze`), `lighthouserc.json`, mocked-time/timezone unit tests, and Playwright audit suite (`tests/e2e/audit.spec.ts`).

### Changed
- Restored strict per-request nonce CSP (`src/proxy.ts` + `await headers()` in `src/app/layout.tsx`) and removed root `loading.tsx` skeleton wrapper so SSR HTML renders full page content directly.
- Removed unused `react-hook-form`, `@hookform/resolvers`, and `framer-motion`; converted `FolkBorder` and `TracesWordmark` to Server Components; pre-rendered Home QR codes server-side (`CLS = 0`, Mobile Performance `93`, Accessibility `100`, Best Practices `100`, SEO `100`).
- Improved `200%` text zoom wrapping across `SiteHeader`, `SiteFooter`, `Card`, `QRCard`, `Countdown`, `Accordion`, `Ribbon`, and `BrushStroke`.

## [0.2.0] - 2026-12-08 (Phase A — Core Public Website)
### Added
- Global site shell (`SiteHeader`, mobile `Drawer` navigation, `SiteFooter` with verified accreditations guard, SDG badges, and client-assembled `EmailAddress`).
- Complete Home landing page (`/`) featuring institutional header, signature `TracesWordmark`, `BrushStroke` tagline, prize pool `Ticket`, live `Countdown`, deadline `Ribbon`, 5 event categories, dual `QRCard`s, UN SDG 4/5/8 alignment, FAQ preview, `.ics` download, and JSON-LD structured data.
- Events explorer (`/events`) with category/day/mode/search filters, `localStorage` "My Events" shortlist with overlap clash detection (`src/lib/shortlist.ts`), and dynamic category & event detail pages (`/events/[slug]`) with scoped `--accent` theming and single-event `.ics` export.
- Schedule (`/schedule`) with Day 1 / Day 2 `Tabs`, category & shortlist filtering, and `Timeline`.
- About & Team (`/about`), Visit & Campus Guide (`/visit`), searchable FAQ (`/faq`), Sponsors (`/sponsors`), Gallery (`/gallery`), and Legal pages (`/legal/code-of-conduct`, `/legal/privacy`, `/legal/terms`), plus updated `sitemap.ts`.
- Populated real TRACES 2027 dataset from the festival bundle: 22 competitions (`src/data/events.ts`), 22 official PDF rulebooks in `public/rulebooks/`, 25 Day 1 & Day 2 schedule slots (`src/data/schedule.ts`), Faculty Coordinators & Students in Charge (`src/data/team.ts`), official registration URL, and ₹531 single pass fee (`src/config/site.ts`, `src/data/faq.ts`).
- Fixed `src/proxy.ts` CSP `script-src` for statically pre-rendered Next.js production builds (`next start`).
- Unit tests (`ics`, `shortlist`, `seo`, `EmailAddress`) and Playwright + `@axe-core/playwright` e2e suite (`tests/e2e/phaseA.spec.ts`).

## [0.1.0] - 2026-12-08 (Phase 0 — Foundation)
### Added
- Next.js App Router + TypeScript strict + Tailwind CSS v4 + Framer Motion + Zod + QRCode scaffold with pinned dependencies.
- Design tokens, fluid typography (`Bricolage Grotesque`, `Plus Jakarta Sans`, `Kaushan Script`, `JetBrains Mono`, `Noto Sans Tamil`), and WCAG AA contrast utilities (`src/styles/globals.css`, `src/lib/contrast.ts`).
- Central fest configuration (`src/config/site.ts`), Zod env validation (`src/lib/env.ts`), feature flags (`src/lib/flags.ts`), and clearly marked `/public/brand/` placeholder SVGs.
- Signature graphics (`TracesWordmark`, `HandPrint`, `FolkBorder`, `BrushStroke`, `PaintBlob`, `TornEdge`).
- Full UI primitive library (`Button`, `Chip`, `Badge`, `Card`, `Tabs`, `Accordion`, `Dialog`, `Drawer`, `Toast`, `Input`, `Select`, `Checkbox`, `Textarea`, `Skeleton`, `EmptyState`, `Ribbon`, `Ticket`, `Countdown`, `Timeline`, `QRCard`, `Stat`, `Marquee`).
- Living style guide at `/dev/design-system` (dev/flag-gated), themed `404`, error, loading, `robots.ts`, `sitemap.ts`, and CSP middleware.
- Unit tests (Vitest), Playwright + `@axe-core/playwright` e2e tests, brand/contact hygiene script, GitHub Actions CI, `OWNER_TODO.md`, and `docs/DECISIONS.md`.
