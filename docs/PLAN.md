# TRACES '27 — Upgrade & Hardening Plan (`v3.1`)

> **Plan Date:** 2026-12-11 (Asia/Kolkata)  
> **Reference Audit:** [docs/AUDIT.md](file:///c:/Users/ELCOT/Downloads/traces%20web/docs/AUDIT.md)  
> **Branching Strategy:** Reconcile/commit clean baseline on feature branch; execute **strictly one named phase at a time** (`P1` -> `P2` -> `P3` -> `P4` -> `P5` -> `P6` -> `P7` -> optional `P8`) on feature branches with small conventional commits and Vercel Previews; never push to `main`/`master` without owner merge approval.

---

## 1. What Exists vs What Will Change

### Already Built & Preserved
- **Core Stack & DB:** Next.js `16.5.1` App Router, Tailwind v4, TypeScript strict, Neon Postgres + Drizzle ORM (`39` tables, `FORCE ROW LEVEL SECURITY` under `traces_app`), existing seeded records (`22` events, `25` schedule slots, `10` venues, `5` categories, `6` FAQs, `4` points config tiers, `1` participant/college/registration/payment/QR pass), and `22` PDF rulebooks in `public/rulebooks/`.
- **Security & Infra Primitives:** Per-request nonce CSP (`src/proxy.ts`), `check:brand` secret-boundary hygiene, `pricing.ts` integer-paise arithmetic (`53100 + max(0, n-4)*7900`), `TRACESTONE_27_<8 random digits>` CSPRNG generator (`participant-id.ts`), Razorpay adapter (`src/lib/payments/razorpay.ts`), transactional 15-min hold (`fulfill.ts`), legacy CSV importer (`legacy-import.ts`), ID+DOB constant-time `/lookup` with 5-fail lockout, admin RBAC/TOTP MFA guard, admin-only PDF/PNG/CSV exports, append-only `points_ledger`, offline IndexedDB scanner, DPDP 90-day retention & deletion queue, `/legal/refund` + `/legal/privacy` + `/legal/terms`.

### Phase-by-Phase Delta to Reach v3.1 Compliance

- **P1 — Foundation Reconciliation & Hardening:**
  - Commit/clean the existing P7 working tree or isolate cleanly on feature branch before starting P1 checks.
  - Audit all `39` tables & migrations (`0001`–`0004`) against P1 schema requirements (verify `admin_users`, `lookup_attempts`, `consent_log`, `college_aliases`, `team_profiles`, `points_ledger` immutability, `participants.public_id` & `entitlement`).
  - Ensure `zod` env validation (`src/lib/env.ts`) enforces strict production secrets (`ADMIN_ALLOWLIST_EMAILS`, `LOOKUP_COOKIE_SECRET`, `IP_HASH_SALT`), `ENABLE_NEW_REGISTRATION=false`, `ENABLE_PAYMENTS`, `PAYMENT_MODE`, `MAINTENANCE_MODE`, `ENABLE_LIVE_MODE=auto`, `ENABLE_INTRO`, `GST_INCLUSIVE`, and add `BRAND_WORDMARK` (`'poster' | 'lion'`, default `'poster'`).
  - Verify `withRlsContext` is used everywhere (eliminate remaining raw `getDb()` reads in `/admin` and `/college-dashboard`).
  - Ensure `/admin` middleware/proxy and server pages enforce allowlist + MFA + audit logging.

- **P2 — Registration, Pricing Cleanup, Payments, IDs, Legacy Import:**
  - **Delete `src/components/pricing/FeeCalculator.tsx`** and its test/imports from `/`, `/faq`, `/register` (v3.1 L1: NO fee calculator widget anywhere on the site).
  - Grep and eliminate every remaining `"one fee"`, `"one-pass"`, `"One single pass"`, `"all events"`, `"all competitions"` (where describing pricing), and `"TRACES27-XXXXX"` string across `HighlightsCarousel.tsx`, `HospitalityTabsClient.tsx`, `proshows/page.tsx`, `dashboard/*`, `portal/page.tsx`, and `legal/*`.
  - Keep plain-text fee line (`buildFeeShortLine`) on Home, FAQ, and `/register`, and add the static price table (`<=4: ₹531`, `5: ₹610`, `6: ₹689`, `7: ₹768`, `8: ₹847`) inside the FAQ fee answer (`F1`, `F4`).
  - Fix `HighlightsCarousel` slide 7 CTA when `ENABLE_NEW_REGISTRATION=false` so only ONE canonical registration path is active (`F2`).
  - Point `register/order/route.ts` capacity & event metadata validation to DB `events` table (with static fallback only if DB unconfigured).
  - Wire optional-email receipt dispatch if owner supplies transactional email credentials.

- **P3 — Lookup, Unified Participant Portal, Admin Core (`F5`, `F7`, `L4`):**
  - **F5:** Remove `"Admin Console"` and `"College Delegation"` from `SiteHeader.tsx` drawer and `SiteFooter.tsx`. Update `src/proxy.ts` / server page guards so unauthenticated visits to `/admin`, `/admin/scanner`, `/dashboard/*`, and `/college-dashboard` redirect cleanly to `/login` (or `/lookup` for participant routes) without rendering page shells or leaking data.
  - **F7:** Merge `/lookup`, `/login`, `/dashboard`, and `/portal` into one coherent participant experience (Participant Portal powered by ID + DOB `/lookup` session cookie, while `/login` + `/admin` handle staff Better Auth + TOTP MFA; remove public participant self-signup from `/login`).
  - **L4:** Remove client-side `"Download PDF"` from `ScheduleClient.tsx` (keep `Print` / view-only schedule) and remove all remaining copy referencing participant PNG/PDF pass downloads. Keep PDF/PNG/CSV exports strictly behind MFA-verified `/api/admin/exports/*`.
  - Add `/data/rulebook.pdf` draft extraction pipeline note/parser stub if PDF supplied, keeping imported events in `is_published = false` draft queue.

- **P4 — Public Pages & Content Fixes (`F3`, `F4`, `F8`, `F10`–`F13`):**
  - Update desktop nav in `SiteHeader.tsx` to `Home, Events, Schedule, Explore, Leaderboard, Team, Hospitality, Lookup, Register` (matching v3.1 P4).
  - **F8:** Remove `secondaryTagline` (`"Where Creativity Takes Flight"`) from `src/app/page.tsx` and `src/config/site.ts` (keep one tagline `"Celebrate Culture, Create Memories"` per L6).
  - **F12:** Remove stray `"T"` watermark `<span>` from `HighlightsCarousel.tsx`.
  - **F13:** Copy-edit Home About paragraph (`"intercollegiate"` repetition).
  - **F11:** Add `:focus-within` pause rule to `.animate-marquee` in `globals.css`.
  - **F4:** Ensure FAQ answers (`fee` with static table, `when-where`, `how-to-register`) are DB-synced or config-generated and accessible (expand key items or render searchable/readable answers).
  - Wire `proshows/page.tsx` and `faq/page.tsx` to `public-data.ts` DB loaders (`faqs`, `schedules`).

- **P5 — Leaderboard, Results, Event-Day Mode:**
  - Verify points ledger, team deduplication, `"T-3"` tie-break, reversing entries, `ENABLE_LIVE_MODE=auto` strip, and IndexedDB offline QR check-in scanner end-to-end against updated P2–P4 DB queries; ensure `Leaderboard` hides/empty-states cleanly when `results: 0`.

- **P6 — `"TRACES LION"` Theme, Mascot System, Cinematic Intro:**
  - First produce updated `/docs/COLOR_AUDIT.md` mapping every token from `"TRACES NIGHT"` (`#0A0B1E`, `#FF2D9B`, `#4D63FF`) to **"TRACES LION"** (`--night #0F0808`, `--surface #1E0D10`, `--raised #2E1216`, `--maroon #7A1020`, `--maroon-bright #B3202F`, `--amber #E39A2D`, `--gold #F5B642`, `--cream #F6E7C8`, `--sand #CDB79A`, `--stone #9A8670`, `--border-strong #8C7358`, `--border-soft rgba(246,231,200,.10)`, `--olive #8A9A3B`, category accents `--rose #E85A6B`, `--amber`, `--leaf #A7B85A`, `--teal #4FB6B0`, `--orchid #B58CE6`, ember & temple gradients).
  - Update `contrast.ts`, `globals.css`, `layout.tsx`, `manifest.webmanifest`, `ogImage.tsx`, error boundaries, `@media print` (`cream`/`ink`), and all components; preserve L9 exemptions (logos on cream shelf, SDG tiles `#C5192D`/`#FF3A21`/`#A21942`, dark-on-white QR codes).
  - Build `src/config/mascot.ts` + `<Mascot variant="full|head|expr-N" />` supporting owner-supplied `/public/mascot/*.webp` & `/public/brand/traces-wordmark-lion.png` with graceful placeholders when absent (`OWNER_TODO.md`). Respect `BRAND_WORDMARK` (`'poster' | 'lion'`).
  - Upgrade "Leave your trace" interaction from handprints to **amber PAW PRINTS** (`<= 40` trail particles, `<= 12` stamps, fine pointers only, off under reduced motion) and replace `HandprintLoader` / 404 glyph with lion mascot variants.
  - Upgrade `CinematicIntroOverlay.tsx` (built LAST in P6) to ruined-temple throne scene (`/public/intro/scene.webp` + `/public/intro/lion-throne.webp`, fallback `/public/mascot/full.webp` over temple-hall silhouette), `<= 20` floating embers, `05 -> 01` glowing `--gold` 5s countdown, 0.6s transition, `sessionStorage` once-per-session on `/` only, Skip/`Esc`/`Enter`, footer `"Replay intro"`, off under reduced-motion/Save-Data/slow connections.

- **P7 — Hardening & Launch (`F9`, Performance, Final QA):**
  - **F9 & Performance:** Fix `TracesWordmark.tsx` `sizes` props per placement (`96px` header, `160px` footer, hero responsive) or SVG wordmark; convert `/` from `force-dynamic` to short-TTL `unstable_cache` / ISR (`revalidate = 60`) for public catalog so TTFB drops from `1,259ms` to `< 150ms`; fix `HighlightsCarousel` dot touch targets (`>= 44px` hit area); reduce `/` First-Load JS `<= 200 KB gz`; reach Lighthouse mobile `>= 90` in all 4 categories (`LCP < 2.5s`, `CLS < 0.05`, `INP < 200ms`).
  - Run full Playwright E2E suite (pricing 1–10, capacity race, duplicate prevention, webhook idempotency, lookup lockout, legacy import, admin exports, mocked IST/non-IST timezones), `axe` across all routes, load test, and update all `/docs/*.md` + before/after screenshots.

---

## 2. Schema Migration Plan

1. **Preserve Existing Data:** Existing Neon database (`participants: 1`, `events: 22`, `schedules: 25`, `venues: 10`, `categories: 5`, `faqs: 6`, `points_config: 4`, `registrations: 1`, `payments: 1`, `qr_passes: 1`) MUST NOT be dropped or truncated.
2. **Existing Migrations (`drizzle/0001`–`0004`):** Already applied on Neon with `FORCE ROW LEVEL SECURITY` across all `39` tables.
3. **Incremental v3.1 Migrations (if needed in P1–P6):**
   - `0005_*`: Add `events.eligibility` / `reporting_time` / `registration_instructions` if missing or backfill existing `public_id` / `entitlement` constraints; ensure `faqs` table stays synced with `pricing.ts` via seed/upsert.
   - Zero destructive column drops during fest; all migrations idempotent (`IF NOT EXISTS`) and verified by `rls.test.ts` + `scripts/db-backup.mjs`.

---

## 3. Google Form Cutover Plan (`F2` & `L2`)

1. **Before P2 Approval (`ENABLE_NEW_REGISTRATION=false`, `ENABLE_PAYMENTS=false`):** All public CTAs (`SiteHeader`, Hero, `SiteFooter`, `FloatingFestUtilities`, `HighlightsCarousel`, `/events/[slug]`) point exclusively to `NEXT_PUBLIC_REGISTRATION_URL` (`https://forms.gle/A482mAVn6yXdbnBt6`). `/register` displays a closed-wizard info card linking to the Google Form (zero `<FeeCalculator />`).
2. **TEST-Mode Deployment (~20 Dec 2026):** Enable `ENABLE_NEW_REGISTRATION=true` and `ENABLE_PAYMENTS=true` with `PAYMENT_MODE=test` on **Vercel Preview** only; verify 1–10 event pricing, Razorpay test signature + webhook idempotency, 15-min hold, capacity race, duplicate check, and `TRACESTONE_27_XXXXXXXX` IDs.
3. **Cutover & Legacy Import (~26 Dec 2026, after owner approval):**
   - Owner freezes Google Form, sets `PRICING_CUTOVER_AT` (IST), and exports final Google Form CSV.
   - Admin runs `/admin` Legacy Import (`dry_run` preview -> `commit`) assigning `source='legacy_import'`, `entitlement='all_events'`, organiser-supplied payment status, and permanent `TRACESTONE_27_XXXXXXXX` IDs (`"Legacy pass (all events)"`, zero re-payment).
   - Admin exports `"ID delivery list"` (`name, mobile, ID`) for participant broadcast.
4. **Live Cutover:** Flip `ENABLE_NEW_REGISTRATION=true`, `ENABLE_PAYMENTS=true`, `PAYMENT_MODE=live` in Vercel Production and update Google Form description/auto-reply to `https://traces-2027.vercel.app/register`.

---

## 4. Key Risks & Mitigations

| Risk | Mitigation |
|---|---|
| Uncommitted P7 workspace edits colliding with P1–P6 phase branches | Snapshot/commit or branch cleanly before starting P1; verify every test after each phase. |
| Missing owner assets (mascot cutouts, lion wordmark, throne art, Razorpay keys, allowlist, rulebook PDF) | Strict non-fabrication rule: build clean placeholders/empty states, fail closed (`503`/`403`), and track every item in `/OWNER_TODO.md`. |
| Lighthouse mobile `Performance` (`74`) / `TBT` (`1060ms`) / `target-size` (`97`) regressions | Cache public catalog reads with short ISR/revalidation, fix `TracesWordmark` `sizes`, dynamic-import heavy client modules, and enlarge carousel dot hitboxes to `44px`. |
| Unauthenticated access or PII leak via `/dashboard`, `/college-dashboard`, `/admin`, `/lookup` | Proxy + server-side redirects for protected HTML routes, remove nav/footer admin links (`F5`), unify participant portal around ID+DOB zero-download lookup (`F7`, `L4`). |

---

## 5. Missing Owner Inputs

Tracked in full in [OWNER_TODO.md](file:///c:/Users/ELCOT/Downloads/traces%20web/OWNER_TODO.md).
