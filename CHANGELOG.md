# Changelog

## [1.1.0] - 2026-12-12 (60/30/10 Color Ratio Enforcement & Audit #2 Fixes)
### Added
- Automated Playwright 60/30/10 pixel distribution test (`tests/e2e/color-ratio.spec.ts`) enforcing `BASE` `52–70%`, `SUPPORT` `20–38%`, and `ACCENT <= 12%` across `/`, `/events`, `/schedule`, `/register`, `/lookup`, and `/leaderboard` at `375px` and `1440px`.
- Dedicated `/events/opengraph-image.tsx` and `/events/twitter-image.tsx` (`1200x630` PNG) eliminating 404s on `/events` share image requests.
- Unauthenticated-access E2E suite in `tests/e2e/p7-hardening.spec.ts` and mocked deadline override/category tests in `src/config/__tests__/site.test.ts`.
- Complete Audit #2 & Ratio documentation (`docs/AUDIT_2.md`, `docs/RATIO_AUDIT.md`) plus BEFORE/AFTER screenshots (`docs/screens/audit2/`).

### Changed
- Grouped `:root` TRACES LION palette tokens in `src/styles/globals.css` by `BASE (60%)`, `SUPPORT (30%)`, and `ACCENT (10%)`; downgraded large accent blocks (`Ribbon` -> `--raised`, `HospitalityTabsClient` active tabs -> `--raised` + `--amber`, extra gold CTAs -> `--maroon` / `--cream`), converted `SiteFooter` top band to sole `--maroon` band (`cream on maroon = 8.9:1`), and applied `.cream-surface` balance bands on `/`, `/events`, and `/schedule` with WCAG AA contrast fixes (`FeeScheduleTable`, `Accordion`, `Timeline`, `Chip`, `Input`, `Button`).
- Centralized `REGISTRATION_DEADLINE_AT` & `PARTICIPANTS_SECTION_MIN` in `src/lib/env.ts` / `src/config/site.ts` (`G1`, `G4`), replaced `"strategy events"` wording in About/Carousel with dynamic cluster names (`G3`), replaced missing combined rulebook QR card with per-event PDF guidance (`G5`), gated unverified FAQ claims behind `faqPolicies` `verified: false` (`G6`), retained `priority` solely on Hero logo (`G7`), added missing FAQ/Hospitality/Maintenance email `CopyButton`s (`G8`), added Pause/Play & keyboard navigation to carousels (`G9`), added `no-store`/`noindex` to `/api/scanner/*` & `/api/dashboard/*` gates, and cleaned remaining export hexes to `DESIGN_PALETTE` (`G10`).

## [1.0.0] - 2026-12-11 (Master Platform Upgrade P1–P7 Complete)
### Added
- **P1 Foundation**: PostgreSQL `FORCE ROW LEVEL SECURITY` via non-`BYPASSRLS` role `traces_app` across all tables (`drizzle/0001`–`0002`), Better Auth TOTP MFA (`ADMIN_ALLOWLIST_EMAILS`), audit-logged mutations (`audit_log`), Zod env config, and centralized integer-paise pricing (`src/config/pricing.ts`).
- **P2 Registration & Razorpay Checkout**: Multi-step `/register` wizard with session-draft autosave, plain-text fee disclosure generated from `pricing.ts` (`₹531` for up to 4 events, `+₹79` per extra event, zero fee-calculator widget), static price table on `/faq`, gateway-agnostic Razorpay checkout/signature verification & idempotent webhook handler (`/api/webhooks/razorpay`), CSPRNG `TRACESTONE_27_XXXXXXXX` IDs, grandfathered CSV legacy import (`entitlement='all_events'`), and `/legal/refund`.
- **P3 Lookup & Admin Core**: Unified zero-download ID+DOB participant portal (`/lookup` / `/dashboard`, redirecting unauthenticated `/admin` / `/dashboard` / `/college-dashboard` cleanly without nav links), constant-time `/lookup` verification (`5`-attempt `15`-min lockout, salted IP hash, 15-min signed `httpOnly` cookie, masked mobile), and MFA Admin exports (server PDF/PNG cards, CSV rosters, ID delivery list, pending college approvals/alias merges, CSV/JSON/rulebook draft staging).
- **P4 DB-Backed Catalog & Defect Fixes**: Eliminated `/events` rulebook fallbacks (`NEXT_PUBLIC_RULEBOOK_URL`), synced FAQs (`when-where`, `how-to-register`, `fee` open by default), removed duplicate tagline and stray Highlights watermark, fixed countdown initial SSR state & marquee focus pause, wired Events/Schedule/Explore/Team/Proshows/Home Colleges to Postgres (`src/lib/public-data.ts`), added `/explore/[slug]` venues and Google Form 5 whitelisted staff coordinator staging (`/api/admin/team-import`).
- **P5 Leaderboard & Live Check-In**: Append-only `points_ledger` with reversal entries, rank-delta snapshots (`leaderboard_snapshots`), `T-3` tie formatting, `ENABLE_LIVE_MODE` (`auto` from `2027-01-23 06:00 IST`), `/results` quick link, and offline IndexedDB QR gate scanner (`/admin/scanner`).
- **P6 TRACES LION Theme, Mascot & Ruined-Temple Intro**: Complete warm obsidian/burgundy/amber-gold theme palette (`#0F0808` / `#1E0D10` / `#2E1216` / `#7A1020` / `#B3202F` / `#E39A2D` / `#F5B642` / `#F6E7C8`), Cream Logo Shelves, dark `next/og` cards & manifest, print cream override (`@media print`), WCAG AA contrast tests, `<Mascot />` expression mapping (`src/config/mascot.ts`), amber `<PawPrint />` cursor trail & hero click-stamps (`PawTraceField`), and ruined-temple throne 5s `ENABLE_INTRO` overlay (`CinematicIntroOverlay`).
- **P7 Hardening, DPDP & Launch Ops**: Retired legacy unverified `POST /api/registrations` (`410`), wired persistent Postgres rate limits + Turnstile on checkout, updated Festival/Event JSON-LD `offers` dynamically from `pricing.ts` and the `10 Jan 2027 IST` deadline, tightened `TracesWordmark` `sizes` & `next.config.ts` `deviceSizes` (F9) + 44px Highlights touch targets, added DPDP Act 2023 `90`-day retention & self-serve deletion queue (`deletion_requests`, `/legal/privacy`, `/api/admin/privacy`, `scripts/dpdp-purge.mjs`), added `/api/health`, logical DB backup/restore scripts (`scripts/db-backup.mjs`, `scripts/db-restore.mjs`), surge load test (`scripts/load-test.mjs`), `docs/SECURITY.md`, `docs/RUNBOOK.md`, and `docs/CONTENT_GUIDE.md`.

## [0.3.0] - 2026-12-09 (TRACES Color Theme Migration — `theme/traces-palette`)
### Added
- Complete color inventory ([docs/COLOR_AUDIT.md](file:///c:/Users/ELCOT/Downloads/traces%20web/docs/COLOR_AUDIT.md)), token/accessibility guide ([docs/THEME.md](file:///c:/Users/ELCOT/Downloads/traces%20web/docs/THEME.md)), and non-color observations ([docs/OUT_OF_SCOPE.md](file:///c:/Users/ELCOT/Downloads/traces%20web/docs/OUT_OF_SCOPE.md)).
- Baseline BEFORE and verified AFTER screenshots across 18 routes × 4 widths (375, 768, 1024, 1440px) plus mobile Lighthouse & `axe-core` reports in `docs/screens/before/` and `docs/screens/after/`.
- Full Step 2 raw palette (`--ivory`, `--paper`, `--ink`, `--muted`, `--blue*`, `--magenta*`, `--gold*`, `--orange*`, `--teal*`, `--purple*`, `--crimson*`, `--mint`, `--night`, `--surface`), RGB alpha channel helpers, gradients (`--gradient-festival` with 25% purple stop, `--gradient-sunrise`, `--gradient-gold`, `--gradient-night`), `--wash-hero`, `--shadow-blue`, `--shadow-magenta`, and semantic aliases (`--bg`, `--bg-alt`, `--surface-card`, `--text`, `--text-muted`, `--link`, `--border`, `--accent`, `--focus-ring`) in `src/styles/globals.css`.
- Global `::selection` (`--gold-light` / `--ink`), `--blue` scrollbar thumb, `--magenta-deep` `caret-color` & `accent-color`, `prefers-contrast: more`, and `@media (forced-colors: active)` accessibility rules.

### Changed
- Migrated all homepage sections, `HighlightsCarousel`, `SiteHeader` (translucent `--ivory`), `SiteFooter` (`--ink` with reversed wordmark & `--gold` hovers), `FloatingFestUtilities`, `ClusterEventTabs`, `CampusExploreClient`, `HospitalityTabsClient`, `TeamCarouselClient`, `LeaderboardClient`, and `proshows/page.tsx` from legacy `--plum`/`--charcoal`/`--coral` tokens to the final TRACES Light Editorial palette (`--ivory` + `--wash-hero` alternating with `--paper`).
- Updated `Button` (`--magenta-deep` primary / `1.5px --blue` secondary), `Badge`, `Card` (35% category-tinted hover shadow), `Chip`, `Ribbon` (`>=19px` bold `--crimson` on `--mint`), `Countdown` (white tiles + 3px `--gradient-festival` top bar), `Toast` (white surface + 4px semantic left border), `Skeleton` (shimmer), and form inputs (`--crimson` + `AlertCircle` icon).
- Updated `DigitalPassCard` canvas to read `:root` CSS variables via `getComputedStyle` on a print-friendly Ivory base with `--blue` role stripe while preserving dark-on-white QR codes; aligned `ScheduleClient` `pdf-lib` export colors with `DESIGN_PALETTE`.
- Updated `public/manifest.webmanifest` (`theme_color: "#1D2DBA"`, `background_color: "#FBF9F4"`), `apple-touch-icon.png` / `icon-512-maskable.png` padding backdrop to `--ivory`, `layout.tsx` (`colorScheme: "light"`), and `src/lib/ogImage.tsx` with bottom 8px `--gradient-festival` bar.
- Fixed reduced-motion `Marquee` horizontal overflow and converted decorative footer watermark to pure SVG so `axe-core` reports zero violations across all 18 routes.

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
