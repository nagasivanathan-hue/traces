# TRACES '27 — Audit #2 Baseline Report (`AUDIT_2.md`)

**Target Audited:** Live Production (`https://traces-2027.vercel.app`) & Clean Feature Branch Baseline (`audit/ratio-and-audit-2` at commit `57ea609`)  
**Audit Date:** 12 December 2026  
**Scope:** Security (A), Payments in TEST mode (B), Deadline consistency (C), Crawl & Content QA (D), SEO & Sharing (E), Accessibility (F), Performance (G), Intro & Mascot (H), Operations (I).

---

## Executive Summary

| Severity | Finding | Evidence / File | Proposed Fix |
| --- | --- | --- | --- |
| **Critical** | 60/30/10 palette ratio out of bounds (`BASE 90–96%`, `SUPPORT 1.3–3.8%`) | `src/styles/globals.css`, `src/app/page.tsx`, `SiteFooter.tsx`, `Ribbon.tsx` | Group tokens by role; downgrade `Ribbon`, duplicate gold buttons & active tabs; introduce `--maroon` footer top band + editorial `--cream` panels (`tests/e2e/color-ratio.spec.ts`). |
| **High** | `/events/opengraph-image` returns **404** (`text/html`) on share preview crawls | Live probe `GET /events/opengraph-image -> 404`; `src/app/events/` missing `opengraph-image.tsx` | Add `src/app/events/opengraph-image.tsx` & `src/app/events/twitter-image.tsx` (G10). |
| **High** | Hardcoded `"strategy events"` and static categories in About copy + Carousel | `src/app/page.tsx:393`, `src/components/home/HighlightsCarousel.tsx:72-76` | Remove `"strategy events"`; generate category prose dynamically from `siteConfig.categories` (G3). |
| **High** | Lighthouse mobile Performance `58` on `/` (`LCP 3141ms`, `TBT 5388ms`) and `69–71` on inner routes | `run_lighthouse.mjs` baseline capture on built `next start` | Defer non-critical intro canvas/hydration impact on LCP, fix `SiteHeader` logo `priority={false}` (Hero logo only `priority`), optimize Hero logo size (`G7`). |
| **Medium** | `/api/scanner/roster` & `/api/scanner/verify` 401 responses lack `Cache-Control: no-store` and `X-Robots-Tag: noindex` | Live probe: `GET /api/scanner/roster -> 401 cc=public, max-age=0, must-revalidate` | Add `NO_STORE_HEADERS` on `requireAdminApiUser` / scanner API responses (A/G10). |
| **Medium** | Participating Colleges renders below minimum threshold (`length > 0` instead of `>= PARTICIPANTS_SECTION_MIN=5`) | `src/app/page.tsx:652` | Enforce `PARTICIPANTS_SECTION_MIN` (default `5`) on Home Participating Colleges and Leaderboard threshold (G4). |
| **Medium** | `"SCAN FOR RULEBOOK"` QRCard still renders empty box on `/` when `urls.rulebook` is `null` | `src/app/page.tsx:616-623` | Replace missing combined rulebook QR card with single clean state linking to per-event PDFs on `/events` (G5). |
| **Medium** | Unverified FAQ claims hardcoded as confirmed (`08:30 AM` check-in, ID card rule, "across India") + 6 events missing coordinator contacts | `src/data/faq.ts:37,49`, `src/lib/public-data.ts:301`, `src/data/events.ts` (`solo-singing`, `group-singing`, `instrumentals`, `movie-verse`, `the-literary-escape-room`, `the-word-rush`) | Gate unverified FAQ details behind `verified:false` config & surface remaining gaps in `OWNER_TODO.md` (G6). |
| **Medium** | `HighlightsCarousel` lacks pause/play control, Left/Right keyboard nav, and polite live region announcement | `src/components/home/HighlightsCarousel.tsx:101-179` | Add accessible Pause/Resume toggle, keyboard ArrowLeft/ArrowRight support, and polite non-spam announcement (G9). |
| **Medium** | `REGISTRATION_DEADLINE_AT` hardcoded inside `site.ts:71` (`2027-01-15T23:59:59+05:30`) instead of env/single config helper; poster shows `JAN 10` vs site `JAN 15` | `src/config/site.ts:70-74`, `src/lib/env.ts` | Expose single `REGISTRATION_DEADLINE_AT` config + env override, route every deadline surface through it, keep `TODO(owner)` (G1). |
| **Low** | Server-side admin PNG exports (`src/lib/admin/exports.ts`, `png-raster.ts`) still reference old ivory/cobalt hexes (`#FBF9F4`, `#1D2DBA`, `#C0126F`) | Hex grep in `src/lib/admin/exports.ts:108-215` | Migrate print/card constants to `DESIGN_PALETTE` / `LION_PALETTE` tokens in `contrast.ts`. |
| **Low** | Large rulebook PDFs (`solo-singing.pdf`, `group-singing.pdf`, `instrumentals.pdf` at `~4.1 MB` each) | `public/rulebooks/` size check | Document in `OWNER_TODO.md` / report for PDF compression; keep working links. |

---

## Section-by-Section Findings & Evidence

### A. Security (Highest Priority)
Live unauthenticated HTTP checks against `https://traces-2027.vercel.app` (no redirects followed):
```text
GET   /admin                           -> 307 loc=/login?next=%2Fadmin cc=private, no-store
GET   /admin/scanner                   -> 307 loc=/login?next=%2Fadmin%2Fscanner cc=private, no-store
GET   /dashboard                       -> 307 loc=/login?next=%2Fdashboard cc=private, no-store
GET   /dashboard/pass                  -> 307 loc=/login?next=%2Fdashboard%2Fpass cc=private, no-store
GET   /dashboard/events                -> 307 loc=/login?next=%2Fdashboard%2Fevents cc=private, no-store
GET   /college-dashboard               -> 307 loc=/login?next=%2Fcollege-dashboard cc=private, no-store
GET   /api/admin/participants          -> 401 cc=no-store body='{"error":"Admin authentication required.","code":"UNAUTHENTICATED"}'
GET   /api/admin/events                -> 401 cc=no-store
GET   /api/admin/results               -> 401 cc=no-store
GET   /api/admin/exports/card          -> 401 cc=no-store
GET   /api/admin/exports/report        -> 401 cc=no-store
GET   /api/admin/reconciliation        -> 401 cc=no-store
GET   /api/scanner/roster              -> 401 cc=public, max-age=0, must-revalidate   <-- FIX: add no-store
POST  /api/scanner/verify              -> 401 cc=public, max-age=0, must-revalidate   <-- FIX: add no-store
PATCH /api/dashboard/profile           -> 401 cc=no-store body='{"error":"Authentication required."}'
POST  /api/registrations               -> 410 cc=no-store body='{"error":"Direct unverified registration has been retired..."}'
```
- **Lookup Security (`/api/lookup`):** Wrong ID, malformed ID, and wrong DOB all returned identical `401` (`{"error":"Details don't match"}`) with `Cache-Control: no-store, no-cache, must-revalidate, private` and `X-Robots-Tag: noindex, nofollow, noarchive`. Subsequent probes hit `429` (`Too many failed attempts for this ID. Locked for 15 minutes.`, `"locked":true`).
- **Headers on `/`:** `content-security-policy` with per-request `nonce` and `'strict-dynamic'`, `strict-transport-security: max-age=63072000; includeSubDomains; preload`, `x-frame-options: DENY`, `x-content-type-options: nosniff`, `referrer-policy: strict-origin-when-cross-origin`, `permissions-policy: camera=(), microphone=(), geolocation=(), interest-cohort=()`.
- **Bundles & Source Maps:** Zero `.map` files in `.next/static`; grep for `SUPABASE_SERVICE_ROLE`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, `BETTER_AUTH_SECRET`, `PASS_SIGNING_SECRET`, `LOOKUP_COOKIE_SECRET`, `postgresql://`, `npg_` across `.next/static/chunks/**/*.js` returned `0` hits.
- **RLS Suite (`src/db/__tests__/rls.test.ts`):** 5/5 tests pass against Neon Postgres confirming anon isolation, participant self-isolation, coordinator scoping, and `points_ledger` append-only immutability.

### B. Payments (TEST Mode)
- `src/app/api/registrations/order/route.ts` recomputes `calculateRegistrationFeePaise(uniqueSlugs.length)` strictly on the server from DB/catalog slugs (`BASE_FEE_PAISE = 53100` for 1–4 events, `+7900` per extra event), ignoring client totals.
- `src/lib/registrations/fulfill.ts` expires 15-minute holds (`status = 'created' AND expires_at <= now`), checks capacity inside DB transaction, rejects duplicate `(phone, dob, lower(trim(fullName)))`, preserves grandfathered `entitlement = 'all_events'`, and assigns `TRACESTONE_27_XXXXXXXX` via `crypto.randomInt`.
- `src/app/api/webhooks/razorpay/route.ts` verifies HMAC over raw request body and deduplicates via unique `gateway_event_id`.
- `src/app/api/admin/reconciliation/route.ts` surfaces mismatches (`paidOrderWithoutPayment`, `amountMismatches`, `expiredUnpaidHolds`, `gatewayMismatches`).
- Remaining blocker for live payments: Razorpay TEST credentials (`RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`) + institutional approval (`OWNER_TODO.md`).

### C. Deadline Consistency (`G1`)
- Current `siteConfig.registrationDeadline` in `src/config/site.ts:70-74` is `2027-01-15T23:59:59+05:30` (`JAN 15, 2027`) per owner's prior instruction (`27366a9`), whereas the printed poster reads `JAN 10, 2027`.
- All countdown/deadline helpers and tests in `site.test.ts` & `p7-hardening.test.ts` currently hardcode `2027-01-15` inline in `site.ts` rather than consuming a single `REGISTRATION_DEADLINE_AT` config/env source (`lib/env.ts` -> `siteConfig.registrationDeadline`). We will unify this behind `REGISTRATION_DEADLINE_AT` with `TODO(owner)` and test mocked times + non-IST browser timezone.

### D. Crawl & Content QA (`G3`, `G4`, `G5`, `G6`, `G8`, `G10`)
- All 21 crawled routes returned HTTP `200`, `0` broken images, `0` missing `alt` attributes, `0` duplicate DOM IDs, `0` console/page errors, `0` horizontal overflows (`375px` & `1440px`). `/nonexistent-404-route` returned themed `404`.
- All 22 events in `src/data/events.ts` have verified dates, times (`startIso`/`endIso`/`timeDisplay`), venues, `teamSize`, `rules`, and valid existing PDF files in `public/rulebooks/`. Zero same-venue overlapping slots exist across the 25 slots in `src/data/schedule.ts`.
- **Gap D1 (Coordinators):** 6 events have `coordinators: []` (`solo-singing`, `group-singing`, `instrumentals`, `movie-verse`, `the-literary-escape-room`, `the-word-rush`), falling back to the central helpline desk. Documented in `OWNER_TODO.md`.
- **Gap D2 (`G3` About copy & Carousel):** `src/app/page.tsx:393` and `src/components/home/HighlightsCarousel.tsx:72-76` mention `"strategy events"` / `"Quizzing & Strategy"` instead of generating cluster wording dynamically from `siteConfig.categories`.
- **Gap D3 (`G4` Participating Colleges & Leaderboard):** `page.tsx:652` renders if `participatingColleges.length > 0` instead of `>= PARTICIPANTS_SECTION_MIN` (`5`).
- **Gap D4 (`G5` Rulebook):** `page.tsx:618` still shows an empty `"SCAN FOR RULEBOOK"` QRCard block on `/` when `siteConfig.urls.rulebook` is null.
- **Gap D5 (`G6` Unverified FAQ claims):** `src/data/faq.ts:37,49` & `src/lib/public-data.ts:301` hardcode unverified specifics (`"open to college students across India"`, `"08:30 AM at the College Entrance"`, `"Valid college ID cards"`).

### E. SEO & Sharing
- `/robots.txt` (`200`), `/sitemap.xml` (`200`, `8679` bytes), `/opengraph-image` (`200`, `1200x630` PNG), `/events/solo-singing/opengraph-image` (`200`, PNG) all work cleanly.
- **Defect:** `/events/opengraph-image` returned **404** because `src/app/events/opengraph-image.tsx` was not defined. Will add dedicated `/events/opengraph-image.tsx` + `twitter-image.tsx`.

### F. Accessibility (`G2`, `G9`, `axe`)
- `axe-core` scan across all 21 routes at `375px` and `1440px` reported **0 violations**.
- **Improvements needed:**
  - `G2` (`Marquee.tsx` & `SiteFooter.tsx`): `Marquee` already uses `aria-hidden="true"` on the duplicate loop and pauses on hover/focus CSS; add explicit focusable safety + reduced-motion static clean view.
  - `G9` (`HighlightsCarousel.tsx`): missing pause/resume control, keyboard ArrowLeft/ArrowRight handler, and non-spam slide indicator announcement (`aria-live="polite"` on region change).
  - `Countdown.tsx`: only switches to `role="status" aria-live="polite"` on `isLive` / `isCompleted`, so per-second ticks do NOT spam screen readers. Verified compliant.

### G. Performance & Bundles (`G7`)
- Baseline `.next/static/chunks` JS total: `516.4 KB gz` total across all route chunks (shared framework/main/polyfills `~207 KB` across app).
- Baseline Mobile Lighthouse scores (`http://127.0.0.1:3100`):
  - `/`: Perf **58**, Acc **100**, BP **96**, SEO **100** (`LCP 3141ms`, `CLS 0`, `TBT 5388ms`)
  - `/events`: Perf **71**, Acc **100**, BP **96**, SEO **100** (`LCP 1573ms`, `CLS 0`, `TBT 1974ms`)
  - `/schedule`: Perf **71**, Acc **100**, BP **96**, SEO **100** (`LCP 962ms`, `CLS 0`, `TBT 2262ms`)
  - `/register`: Perf **70**, Acc **100**, BP **96**, SEO **100** (`LCP 1071ms`, `CLS 0`, `TBT 3186ms`)
  - `/lookup`: Perf **69**, Acc **100**, BP **96**, SEO **69** (noindex intentionally), `LCP 1307ms`, `CLS 0`, `TBT 4194ms`
  - `/leaderboard`: Perf **69**, Acc **100**, BP **96**, SEO **100** (`LCP 995ms`, `CLS 0`, `TBT 2590ms`)
- **`G7` Header/Footer Logo defect:** `SiteHeader.tsx:88` sets `priority` on the small header logo (`sizes="112px"`), competing with Hero's `TracesWordmark priority`. Additionally `/brand/traces-logo.png` is `331 KB`. Removing `priority` from Header logo (keeping Hero `priority` only) and constraining Footer `sizes` (`<= 640px`, e.g. `sizes="(max-width: 640px) 160px, 160px"` / `quality`) plus deferring `CinematicIntroOverlay` canvas startup slightly after first paint ensures the intro & canvas never delay LCP.

### H. Intro & Mascot
- `CinematicIntroGate.tsx` & `CinematicIntroOverlay.tsx` implement: exact 5-second (`05 -> 01`) countdown, skippable from first frame (`Skip Intro` button + `Esc`/`Enter`), once per session (`sessionStorage` key `traces27_intro_seen_v1`), `/` only, suppressed for `prefers-reduced-motion: reduce`, sound OFF by default (`aria-pressed="false"`).
- **Check Save-Data:** `introUtils.ts` must be verified/updated to honor `navigator.connection.saveData === true` (and verified via unit tests).
- **Mascot Asset Note:** Character mascot (`lion` illustrations) was explicitly removed per direct owner instruction in commit `05ef94a` ("undo the character and remove the white bg in traces"); `p6-dark-theme.spec.ts` asserts `[data-mascot-variant]` count `0`. Do NOT re-introduce character illustrations without owner override.

### I. Operations
- `docs/RUNBOOK.md` exists covering Vercel Pro vs Hobby notice (no commercial transactions on Hobby), Supabase/Neon pause advisory, `/api/health` monitoring (`GET /api/health -> 200`), `MAINTENANCE_MODE=true` kill switch, `npm run db:backup` / `scripts/db-restore.mjs`, `scripts/load-test.mjs`, and DPDP 90-day purge (`npm run dpdp:purge`).
