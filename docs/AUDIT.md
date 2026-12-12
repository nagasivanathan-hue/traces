# TRACES '27 — P0 Master Platform Audit (`v3.1` Baseline)

> **Audit Date:** 2026-12-11 (Asia/Kolkata)  
> **Scope:** Full inspection of workspace (`feat/p7-hardening-launch` with uncommitted P7 changes) AND live deployment (`https://traces-2027.vercel.app`) against **TRACES '27 Final Master Prompt v3.1** (Locked Decisions L1–L10, Live-Site Findings F1–F13, P1–P7 specs).  
> **P0 Mode:** Read-only inspection — zero application source code modified.

---

## 1. Current Platform Inventory

| Subsystem | Observed Implementation | Evidence |
|---|---|---|
| **Framework & Runtime** | Next.js `16.5.1` (`next dev --webpack` / `next build --webpack`), React `19.3.1`, TypeScript `5.9.3` (`strict`) | [package.json](file:///c:/Users/ELCOT/Downloads/traces%20web/package.json), [next.config.ts](file:///c:/Users/ELCOT/Downloads/traces%20web/next.config.ts) |
| **Router & Proxy** | App Router (`src/app/**`, 39 page/route entries + 21 API routes); Next.js 16 request proxy in `src/proxy.ts` generating per-request CSP nonces, `no-store` + `noindex` + early `401` for `/api/admin/*` | [src/proxy.ts](file:///c:/Users/ELCOT/Downloads/traces%20web/src/proxy.ts), [src/app/layout.tsx](file:///c:/Users/ELCOT/Downloads/traces%20web/src/app/layout.tsx) |
| **Styling & Theme** | Tailwind CSS `4.3.5` (`@tailwindcss/postcss`, `@theme inline`). Currently uses **"TRACES NIGHT"** dark navy/magenta/blue tokens (`--night #0A0B1E`, `--surface #14163A`, `--magenta #FF2D9B`, `--blue #4D63FF`), **NOT** v3.1 **"TRACES LION"** warm dark tokens (`#0F0808`, `#1E0D10`, `#2E1216`, `#7A1020`, `#E39A2D`, `#F5B642`, `#F6E7C8`, `#CDB79A`, `#9A8670`, `#8A9A3B`) | [src/styles/globals.css](file:///c:/Users/ELCOT/Downloads/traces%20web/src/styles/globals.css), [src/lib/contrast.ts](file:///c:/Users/ELCOT/Downloads/traces%20web/src/lib/contrast.ts) |
| **Data Sources** | Hybrid: Neon Postgres (`@neondatabase/serverless` `1.2.2`, Drizzle ORM `0.45.4`, 39 tables with `FORCE ROW LEVEL SECURITY` under role `traces_app`) + static TypeScript files in `src/data/*.ts`. `public-data.ts` reads DB for events (`22`), schedules (`25`), venues (`10`), colleges (`1`), team profiles (`0`), announcements (`0`) with static fallback; `faqs` (`6` in DB) still read static `src/data/faq.ts`; `proshows/page.tsx` still imports static `scheduleData`; `sponsors`/`gallery`/`results` (`0` rows in DB) read static empty arrays | [src/db/schema.ts](file:///c:/Users/ELCOT/Downloads/traces%20web/src/db/schema.ts), [src/lib/public-data.ts](file:///c:/Users/ELCOT/Downloads/traces%20web/src/lib/public-data.ts), [src/data/](file:///c:/Users/ELCOT/Downloads/traces%20web/src/data/events.ts) |
| **Backend (Supabase vs Neon)** | **Neon Postgres** (`DATABASE_URL` active in `.env.local` & Vercel) + **Vercel Blob** (`BLOB_READ_WRITE_TOKEN` active). Supabase env vars (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`) exist in `.env.example` & `src/lib/env.ts` as empty strings, unused at runtime | [src/db/index.ts](file:///c:/Users/ELCOT/Downloads/traces%20web/src/db/index.ts), [src/db/rls.ts](file:///c:/Users/ELCOT/Downloads/traces%20web/src/db/rls.ts), [.env.example](file:///c:/Users/ELCOT/Downloads/traces%20web/.env.example) |
| **Auth Providers** | `better-auth` `1.7.30` with Drizzle PG adapter (`user`, `session`, `account`, `verification`, `two_factor`), email+password sign-in/sign-up + `twoFactor()` TOTP plugin. Plus custom HMAC-SHA256 cookie auth (`traces27_lookup_session`, 15 min TTL) for `/lookup` | [src/lib/auth.ts](file:///c:/Users/ELCOT/Downloads/traces%20web/src/lib/auth.ts), [src/lib/lookup.ts](file:///c:/Users/ELCOT/Downloads/traces%20web/src/lib/lookup.ts) |
| **Payment Setup** | Razorpay adapter (`src/lib/payments/razorpay.ts`) behind `PaymentGatewayAdapter` (`orders.create`, checkout/webhook HMAC-SHA256 verification, `fetchOrderPayments` reconciliation), guarded by `ENABLE_PAYMENTS=false` and empty `RAZORPAY_*` keys in `.env.local`; returns `503 GATEWAY_UNCONFIGURED` when unset | [src/lib/payments/razorpay.ts](file:///c:/Users/ELCOT/Downloads/traces%20web/src/lib/payments/razorpay.ts), [src/app/api/registrations/order/route.ts](file:///c:/Users/ELCOT/Downloads/traces%20web/src/app/api/registrations/order/route.ts) |
| **Env Vars (`.env.local`)** | Present: `DATABASE_URL` (+ Neon/PG variants), `BLOB_READ_WRITE_TOKEN`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `PASS_SIGNING_SECRET`, `VERCEL_OIDC_TOKEN`, `AWS_*`/`NEON_*` storage/auth vars. Missing/unset locally: `ADMIN_ALLOWLIST_EMAILS`, `LOOKUP_COOKIE_SECRET`, `IP_HASH_SALT`, `RAZORPAY_*`, `TURNSTILE_*`, `UPSTASH_*`, `NEXT_PUBLIC_RULEBOOK_URL`, `PRICING_CUTOVER_AT` | [.env.example](file:///c:/Users/ELCOT/Downloads/traces%20web/.env.example), [src/lib/env.ts](file:///c:/Users/ELCOT/Downloads/traces%20web/src/lib/env.ts) |
| **Deployment Config** | `next.config.ts` (`poweredByHeader: false`, `avif`/`webp`, HSTS/nosniff/DENY/Referrer-Policy/Permissions-Policy headers); `vercel.app` live deployment; `lighthouserc.json`; `.github/` CI | [next.config.ts](file:///c:/Users/ELCOT/Downloads/traces%20web/next.config.ts), [lighthouserc.json](file:///c:/Users/ELCOT/Downloads/traces%20web/lighthouserc.json) |
| **`src/config/site.ts`** | Central brand, dates (`2027-01-23` / `2027-01-24`, `Asia/Kolkata`), deadline (`2027-01-10T23:59:59+05:30`), prize pool (`₹1,00,000+`), 5 categories, 3 SDGs, 9 accreditations (all `verified: false`), contacts (`+91 90032 14100`, `tracescultural@gmail.com`, `@tracescultural`, `whatsapp.enabled: false`), and `secondaryTagline: "Where Creativity Takes Flight"` (to be dropped per L6) | [src/config/site.ts](file:///c:/Users/ELCOT/Downloads/traces%20web/src/config/site.ts) |

### What Each Portal / Special Route Actually Does Today (Real vs Placeholder)

1. **`/register`** ([src/app/register/page.tsx](file:///c:/Users/ELCOT/Downloads/traces%20web/src/app/register/page.tsx), [RegisterWizardClient.tsx](file:///c:/Users/ELCOT/Downloads/traces%20web/src/components/register/RegisterWizardClient.tsx)):
   - Renders forbidden `<FeeCalculator />` at the top (both when flag is `false` and `true`).
   - When `ENABLE_NEW_REGISTRATION=false` (default & current live behaviour): renders a card linking out to Google Form (`https://forms.gle/A482mAVn6yXdbnBt6`).
   - When `ENABLE_NEW_REGISTRATION=true`: 4-step wizard (`sessionStorage` autosave, DB-backed approved colleges + "Other", conflict check, `TRACESTONE_27_XXXXXXXX` server fulfillment via `/api/registrations/order` + `/api/registrations/verify` + Razorpay checkout). Fails safely with `503 GATEWAY_UNCONFIGURED` until Razorpay keys and `ENABLE_PAYMENTS=true` are provided.
2. **`/login`** ([src/app/login/page.tsx](file:///c:/Users/ELCOT/Downloads/traces%20web/src/app/login/page.tsx), [LoginClient.tsx](file:///c:/Users/ELCOT/Downloads/traces%20web/src/components/auth/LoginClient.tsx)):
   - **Auth Method:** `better-auth` email + password (`POST /api/auth/sign-in/email`, `POST /api/auth/sign-up/email`) + TOTP 2FA challenge (`POST /api/auth/two-factor/verify-totp`).
   - **Data Stored:** Writes to PostgreSQL Better Auth tables: `user` (`id`, `name`, `email`, `email_verified`, `role`, `two_factor_enabled`), `session` (`token`, `expires_at`, `ip_address`, `user_agent`, `user_id`), `account` (bcrypt/scrypt password hash in `password`), and `two_factor` (`secret`, `backup_codes`). Currently `1` user and `4` sessions exist in Neon (`two_factor: 0`).
   - **Behaviour:** Allows public participant self-signup (`Create Participant Account`), redirects non-TOTP users to `/dashboard`, and TOTP users to `/admin`.
3. **`/lookup`** ([src/app/lookup/page.tsx](file:///c:/Users/ELCOT/Downloads/traces%20web/src/app/lookup/page.tsx), [src/app/api/lookup/route.ts](file:///c:/Users/ELCOT/Downloads/traces%20web/src/app/api/lookup/route.ts)):
   - **Real DB-backed ID + DOB lookup**: constant-time HMAC-SHA256 DOB check, `"Details don't match"` generic error, 5-failure / 15-min lockout in `lookup_attempts` (`41` rows in DB) + `rate_limit_buckets`, Turnstile check (active only when `TURNSTILE_SECRET_KEY` is set), sets 15-min signed `httpOnly` cookie (`traces27_lookup_session`), masks phone (`+91 ••••••XXXX`), omits DOB, sets `Cache-Control: no-store` & `X-Robots-Tag: noindex`, renders view-only `<DigitalPassCard />` with no downloads.
   - **Gap:** Separate from `/login`, `/dashboard`, `/portal`; `LOOKUP_COOKIE_SECRET` / `IP_HASH_SALT` fall back to dev strings locally when unset (guarded only on `VERCEL_ENV === "production"`).
4. **`/dashboard` (+ `/dashboard/profile|events|schedule|pass|achievements` & `/portal`)**:
   - **Real DB-backed via Better Auth session email** (`getAuthenticatedParticipantBundle()` matches `participants.email = user.email`), NOT integrated with `/lookup` ID+DOB session.
   - **Unauthenticated behaviour:** Returns HTTP `200` rendering a `"Sign in required"` card instead of redirecting to login / returning 404 (**F5**).
   - **L4 violation:** `/dashboard` card text still advertises `"download PNG or PDF copies"` and `"with PDF export"`, `/dashboard/schedule` renders `ScheduleClient` with a working client-side `pdf-lib` `"Download PDF"` button, `/portal` is an orphan page advertising `"download your signed QR entry pass"`, and `/dashboard/pass` & `/dashboard` copy still reference `"TRACES27-XXXXX"` (**L3/L4/F7**).
5. **`/college-dashboard`** ([src/app/college-dashboard/page.tsx](file:///c:/Users/ELCOT/Downloads/traces%20web/src/app/college-dashboard/page.tsx)):
   - **Unauthenticated behaviour:** Returns HTTP `200` rendering `"College Coordinator Authorisation Required"` + footer instead of redirecting to login / returning 404 (**F5**).
   - **Link exposure:** Exposed publicly in `SiteHeader` drawer and `SiteFooter` (**F5**). Also queries legacy `schema.registrations` by `ilike(collegeName, collegeScope)` using `getDb()` instead of `withRlsContext` and still imports static `eventsData`.
6. **`/admin` & `/admin/scanner`**:
   - **Real DB-backed console** (overview metrics, participant search/status, exports PDF/PNG/CSV logged to `audit_log`, event CRUD + CSV/JSON draft import, college approve/merge, legacy CSV import, points config, results publish/unpublish, DPDP deletion queue, QR check-in scanner with IndexedDB offline roster).
   - **Unauthenticated behaviour:** Returns HTTP `200` rendering `"Staff Authorisation Required"` instead of redirecting to `/login` or returning 404 (**F5**). Also exposed publicly in `SiteHeader` drawer and `SiteFooter` (**F5**). `admin_users` & `admin_roles` have `0` rows in Neon, and `ADMIN_ALLOWLIST_EMAILS` is unset locally.
7. **`/leaderboard` & `/results`**:
   - **Real DB-backed** (`loadLeaderboardPayload()` via `withRlsContext({ role: "anon" })`, `get_college_participant_counts()`, `points_ledger`, `leaderboard_snapshots`). Currently `results: 0`, `points_ledger: 0`, rendering clean empty states ("Official Results & Standings Releasing Soon").

---

## 2. Verification of Live-Site Findings (F1–F13)

| ID | Phase | Verified Status (Codebase & Live `traces-2027.vercel.app`) | Exact Evidence |
|---|---|---|---|
| **F1** | P2 | **OPEN (Partial)** | `"one fee for all events"` strings are gone from `/` & `/faq`, **HOWEVER**: (a) forbidden `<FeeCalculator />` is rendered on `/`, `/faq`, `/register` (live & local); (b) `HighlightsCarousel.tsx:85` says `"₹531 One-Pass Access"`; (c) `HospitalityTabsClient.tsx:114` says `"One single pass enables entry across TRACES '27 competitions"`; (d) `proshows/page.tsx:50,154` says `"Included with ₹531 Pass"` / `"covered under the ₹531 TRACES 2027 pass"`. |
| **F2** | P2 | **OPEN (Partial)** | `ENABLE_NEW_REGISTRATION=false` routes Hero/Header CTAs to Google Form, **but** `HighlightsCarousel.tsx:89` links directly to `/register`, and `/register` renders `<FeeCalculator />` above the Google Form card. |
| **F3** | P4 | **FIXED in code / verify live** | `siteConfig.urls.rulebook` returns `null` when `NEXT_PUBLIC_RULEBOOK_URL` is unset; Home QRCard hides `"Download Rulebook"` with empty state, and `FloatingFestUtilities` falls back to `/events` ("Rules"). Needs check once owner supplies PDF URL. |
| **F4** | P4 | **OPEN (Partial)** | All 6 FAQ entries exist in `faqData` and `faqs` DB table (`6` rows), generated from `pricing.ts`/`site.ts`. However: (a) `/faq` still renders `<FeeCalculator />` above `<FaqClient />`; (b) `buildFeeFaqAnswer()` omits the required static price table (`4 or fewer ₹531, 5 ₹610, 6 ₹689, 7 ₹768, 8 ₹847`); (c) `#fee`, `#when-where`, `#how-to-register` start collapsed (`hidden`) behind accordion buttons (only `#eligibility` open by default). |
| **F5** | P3 | **OPEN (Confirmed Live & Local)** | `SiteHeader.tsx:44-45` and `SiteFooter.tsx:173-182` publicly render `"College Delegation"` (`/college-dashboard`) and `"Admin Console"` (`/admin`). Unauthenticated GETs to `/admin`, `/admin/scanner`, `/dashboard`, `/college-dashboard` return HTTP `200` (with page shell) instead of redirecting to login or returning 404. |
| **F6** | P2 | **FIXED (Verify Wizard)** | `/legal/refund` exists (`200 OK`) and is linked in Footer & `RegisterWizardClient` consent step (`CONSENT_VERSION = "2027-v1"`). |
| **F7** | P3 | **OPEN (Confirmed Live & Local)** | `/lookup`, `/login`, `/dashboard`, `/portal` remain 4 separate flows. `/login` + `/dashboard` rely on Better Auth email+password (+ public participant signup), while `/lookup` uses ID+DOB. `/dashboard/schedule` still provides client-side PDF download (`ScheduleClient.tsx:106`). |
| **F8** | P4 | **OPEN (Confirmed Live & Local)** | `src/app/page.tsx:237-239` renders `siteConfig.secondaryTagline` (`"WHERE CREATIVITY TAKES FLIGHT"`) right underneath `"Celebrate Culture, Create Memories"` (verified on live `/`). |
| **F9** | P7 | **OPEN (Confirmed Live & Local)** | `TracesWordmark.tsx:28` forces `sizes="(max-width: 640px) 92vw, (max-width: 1024px) 720px, 768px"` on all instances, causing live `/` HTML to include `w=3840` in `src` and Playwright DPR 2 to fetch `w=1920` even for the `96×32` navbar logo and `160×53` footer logo. |
| **F10** | P4 | **FIXED** | `Countdown.tsx` uses server `initialNowMs`; live `/` HTML renders `0` `>--<` cells. |
| **F11** | P4 | **OPEN (Partial)** | `Marquee.tsx` has `aria-hidden="true"` on clone and collapses under `prefers-reduced-motion`; `globals.css:441-444` pauses on `:hover` ONLY, missing `:focus-within` pause. |
| **F12** | P4 | **OPEN (Confirmed Live & Local)** | `HighlightsCarousel.tsx:117-122` renders stray `<span aria-hidden="true" ...>T</span>` watermark (present on live `/`). |
| **F13** | P4 | **OPEN (Confirmed Live & Local)** | `src/app/page.tsx:379` reads `"two-day intercollegiate cultural festival uniting intercollegiate talent"` (repeated `"intercollegiate"`, present on live `/`). |

---

## 3. Severity-Ranked Findings (Codebase + Live Site)

### Critical

- **C1 — Theme & Mascot System Mismatch (`TRACES NIGHT` vs `TRACES LION`) [P6]**
  - **Evidence:** `src/styles/globals.css`, `src/lib/contrast.ts`, `src/app/layout.tsx`, `public/manifest.webmanifest` use navy/magenta/electric-blue `"TRACES NIGHT"` tokens (`#0A0B1E`, `#FF2D9B`, `#4D63FF`). `src/config/mascot.ts`, `<Mascot />`, `/public/mascot/`, amber paw-print cursor trail/stamps, and throne-scene lion intro do not exist (site still uses `HandPrint` & `HandprintLoader`).
  - **Impact:** Does not match the canonical character sheet (`/reference/traces_character.jpeg`) or v3.1 `"TRACES LION"` palette (`#0F0808`, `#1E0D10`, `#2E1216`, `#7A1020`, `#E39A2D`, `#F5B642`, `#F6E7C8`).

- **C2 — Forbidden `<FeeCalculator />` Widget & Residual Pass/ID Copy [P2]**
  - **Evidence:** `src/components/pricing/FeeCalculator.tsx` is rendered on `/`, `/faq`, and `/register` (live & local). Residual `"One-Pass Access"` / `"One single pass"` / `"TRACES27-XXXXX"` copy remains in `HighlightsCarousel.tsx`, `HospitalityTabsClient.tsx`, `proshows/page.tsx`, `dashboard/page.tsx`, `dashboard/pass/page.tsx`, `DashboardShell.tsx`.
  - **Impact:** Violates v3.1 L1 ("NO fee calculator widget anywhere on the site") and L3/L4.

- **C3 — Unauthenticated Protected Pages Return `200 OK` & Admin/Delegation Links Exposed Publicly (`F5`) [P3]**
  - **Evidence:** `SiteHeader.tsx` drawer & `SiteFooter.tsx` link to `/admin` and `/college-dashboard`. Unauthenticated requests to `/admin`, `/admin/scanner`, `/dashboard`, `/college-dashboard` return HTTP `200` (`Cache-Control: private, no-store`) with rendered shells instead of redirecting to `/login` (or `/lookup`) or returning `404`.
  - **Impact:** Violates F5 and leaks internal route structure and admin surface to unauthenticated visitors.

### High

- **H1 — Fragmented Participant Portals (`F7`) & Client PDF Download in `/dashboard/schedule` (`L4`) [P3]**
  - **Evidence:** `/login` (Better Auth email/password + public signup), `/dashboard` (email-matched), `/portal` (orphan card), and `/lookup` (ID+DOB) are unmerged. `ScheduleClient.tsx` exposes a client-side `pdf-lib` `"Download PDF"` button on `/schedule` and `/dashboard/schedule`; `/dashboard` and `/portal` text still promises PNG/PDF pass downloads.
  - **Impact:** Violates L4 ("Participants get NO downloads of any kind") and F7.

- **H2 — Mobile Performance Below Target (`Lighthouse Perf = 74`, `LCP = 2.6s`, `TBT = 1,060ms`) & Logo Sizing (`F9`) [P7]**
  - **Evidence:** Lighthouse mobile audit on local production build `/` scored `Perf 74` (`LCP 2626ms`, `TBT 864–1060ms`, `TTFB 1259ms`, `Total Byte Weight 487 KB`). Top JS chunks include `5969` (`170.9 KB gz`), `framework` (`67.3 KB gz`), `3794` (`66.2 KB gz`), `4bd1b696` (`62.8 KB gz`), `main` (`39.0 KB gz`), `polyfills` (`38.7 KB gz`). `page.tsx` uses `force-dynamic` with live DB queries on every `/` hit, and `TracesWordmark.tsx` requests up to `w=3840` (`w=1920` at DPR 2) for a `96px` header logo.
  - **Impact:** Fails P7 budgets (`Performance >= 90`, `LCP < 2.5s`, `First-load JS <= 200 KB gz`).

- **H3 — Missing Production Credentials & Empty Admin/Data Tables (`OWNER_TODO`) [P1/P2/P3]**
  - **Evidence:** Neon DB currently has `admin_users: 0`, `admin_roles: 0`, `two_factor: 0`, `team_profiles: 0`, `sponsors: 0`, `gallery: 0`, `results: 0`, `announcements: 0`. `.env.local` lacks `ADMIN_ALLOWLIST_EMAILS`, `LOOKUP_COOKIE_SECRET`, `IP_HASH_SALT`, `RAZORPAY_*`, `TURNSTILE_*`, `UPSTASH_*`, `PRICING_CUTOVER_AT`, `NEXT_PUBLIC_RULEBOOK_URL`.
  - **Impact:** Razorpay checkout, Turnstile bot protection, Upstash Redis rate limiting, and staff MFA admin login cannot operate until owner supplies keys/allowlists.

- **H4 — Incomplete P4 Content Fixes (`F4`, `F8`, `F11`, `F12`, `F13`) & Static Proshows/FAQs [P4]**
  - **Evidence:** Duplicate tagline (`F8`), stray `"T"` glyph (`F12`), repeated `"intercollegiate"` (`F13`), missing `:focus-within` marquee pause (`F11`), missing static price table in FAQ fee answer + collapsed initial FAQ answers (`F4`), `proshows/page.tsx` importing static `scheduleData` instead of `loadPublicSchedules()`, `faq/page.tsx` ignoring DB `faqs` table.

### Medium

- **M1 — Lighthouse Mobile Accessibility `97` (`target-size` failure on Carousel Dots) [P4/P7]**
  - **Evidence:** `HighlightsCarousel.tsx:168` renders `h-2.5 w-2.5` (`10px × 10px`) tab buttons, failing Lighthouse `target-size` and P7 44px touch target requirement. (All 28 routes passed `@axe-core/playwright` with `0` violations at `375px` and `1440px`.)
- **M2 — `college-dashboard` Bypasses `withRlsContext` & Uses Static `eventsData` [P3]**
  - **Evidence:** `src/app/college-dashboard/page.tsx:44-58` calls `getDb()` directly without `withRlsContext` and maps slugs via static `eventsData`.
- **M3 — `participants.user_id` vs `email` Matching in `/dashboard` & `profile/route.ts` [P3]**
  - **Evidence:** `participant-session.ts:87` and `api/dashboard/profile/route.ts:41` query `participants.email = user.email`, which breaks when participants register without optional email (L4/P2).
- **M4 — Uncommitted P7 Working-Tree Changes & Non-Standard `admin` / `register` Data Queries [P1/P2]**
  - **Evidence:** `git status` shows uncommitted P7 modifications (`src/db/schema.ts`, `src/lib/env.ts`, `drizzle/0004_p7_dpdp_retention.sql`, `src/app/api/privacy/*`, etc.) on branch `feat/p7-hardening-launch`. Also `src/app/admin/page.tsx:82` calls `getDb()` directly instead of `withRlsContext`, and `register/order/route.ts` validates against static `eventsData` instead of DB `events`.

### Low

- **L1 — `src/proxy.ts` Matcher Excludes `/api/auth`, `/api/lookup`, `/api/registrations`, `/api/health` from Nonce/Header Pipeline (API JSON routes don't need HTML CSP, but `/dashboard`, `/college-dashboard`, `/portal` lack early proxy redirect).**
- **L2 — `README.md` / `CHANGELOG.md` / `docs/THEME.md` / `docs/COLOR_AUDIT.md` Reflect `"TRACES NIGHT"` v2 Architecture and Need Updating Alongside P6 Migration.**

---

## 4. Security, Privacy, Correctness, Accessibility, Performance & SEO Summary

- **Security:**
  - All 15 tested unauthenticated `/api/admin/*` and `/api/scanner/*` endpoints returned `401`; `/api/dashboard/profile` returned `401`; retired `POST /api/registrations` returned `410 Gone`; `/api/lookup` returned `200 { authenticated: false }` with `Cache-Control: no-store`.
  - PostgreSQL `ENABLE ROW LEVEL SECURITY` + `FORCE ROW LEVEL SECURITY` verified active on all `39` tables in Neon; `rls.test.ts` (`5/5`) passes.
  - Per-request CSP nonce (`script-src 'self' 'nonce-...' 'strict-dynamic'`) + HSTS/nosniff/DENY active; `npm audit` (both `--omit=dev` and full `735` packages) reports `0` vulnerabilities; `npm run check:brand` passes.
  - **Gaps:** Protected HTML pages (`/admin`, `/admin/scanner`, `/dashboard`, `/college-dashboard`) return `200` unauthenticated; `LOOKUP_COOKIE_SECRET`/`IP_HASH_SALT` not set in `.env.local`; Turnstile disabled when `TURNSTILE_SECRET_KEY` is empty.
- **Privacy (DPDP 2023):**
  - Registration collects `fullName`, `dob` (for ID+DOB lookup), `mobile (+91)`, `college`, `department`, `yearOfStudy`, and optional `email` (no gender collected). `consent_log` & `deletion_requests` tables exist with `DATA_RETENTION_DAYS=90`.
  - `/lookup` masks phone (`+91 ••••••XXXX`) and omits DOB. **Gap:** `/dashboard` & `/api/dashboard/profile` still expose unmasked phone/email tied to Better Auth `user.email`, and `ScheduleClient` allows participant PDF download.
- **Correctness:**
  - Pricing unit tests (`14/14`) pass for 1–10 events (`₹531` ×4, `₹610`, `₹689`, `₹768`, `₹847`, `₹926`, `₹1,005`). `isRegistrationClosed()` & `Countdown` compute accurately in `Asia/Kolkata`. Event count (`22`) and cluster count (`5`) compute dynamically on `/`.
  - **Gaps:** `FeeCalculator` widget present; residual `"One-Pass"` / `"TRACES27-"` strings; FAQ fee answer missing static price table; `proshows` uses static schedule.
- **Accessibility:** `0` `@axe-core/playwright` violations across all 28 routes at `375px` and `1440px`; `0` horizontal overflows across `375/768/1024/1440px`; `1` `<h1>` per route. **Gap:** Lighthouse `target-size` (`97/100`) fails on `HighlightsCarousel` `10px` dots; `Marquee` lacks `:focus-within` pause.
- **Performance:** Lighthouse mobile on `/`: `Performance 74`, `Accessibility 97`, `Best Practices 100`, `SEO 100`, `LCP 2.6s`, `CLS 0`, `TBT 1,060ms`, `Total Weight 487 KB`. First-Load JS chunks exceed `200 KB gz`, and `TracesWordmark` triggers oversized `w=1920`/`w=3840` image requests.
- **SEO:** Unique titles, descriptions, canonicals, `robots.txt`, `sitemap.xml`, `next/og` `1200×630` images, and `Organization` + `Festival`/`Event` JSON-LD (with `INR 531`, `validThrough`, `InStock`) verified in SSR HTML. **Gap:** `sitemap.ts` includes `/login` and omits dynamic DB-added events if any are added post-build unless dynamic.
- **Empty States:** `sponsors` (`0`), `gallery` (`0`), `results` (`0`), `leaderboard` (`0`), and unset `NEXT_PUBLIC_RULEBOOK_URL` all render clean empty states without fabricated data.

---

## 5. BEFORE Verification Artifacts

- **Screenshots (`28` routes × `4` widths = `112` PNGs + `p0-axe-summary.json`):** [docs/screens/p0-before/](file:///c:/Users/ELCOT/Downloads/traces%20web/docs/screens/p0-before/p0-axe-summary.json)
- **Automated Checks Run in P0:** `npm run typecheck` (pass), `npm run lint` (pass), `npm run check:brand` (pass), `npm test` (`25` files / `124` tests pass), `npm audit` (`0` vulnerabilities).
