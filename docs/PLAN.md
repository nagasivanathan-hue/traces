# TRACES '27 — P0 Master Platform Inspection & Upgrade Plan

> **Audit Date**: 2026-12-09 (Asia/Kolkata)  
> **Live Production Inspected**: https://traces-2027.vercel.app (branch `master`, commit `a2aba90`)  
> **Planning Branch**: `docs/p0-inspect-plan`  
> **Status**: P0 Inspection & Plan Complete — **zero application code modified in P0**

---

## 1. Current Architecture & Stack Inventory

| Layer | Current Implementation | Exact Evidence |
|---|---|---|
| **Framework & Runtime** | Next.js `16.5.1` (Webpack build mode `next build --webpack`), React `19.3.1`, TypeScript `5.9.3` (`strict`) | [package.json](file:///c:/Users/ELCOT/Downloads/traces%20web/package.json), [next.config.ts](file:///c:/Users/ELCOT/Downloads/traces%20web/next.config.ts) |
| **Router & Middleware** | App Router (`src/app/**`, 63 routes), Next.js 16 Proxy middleware generating per-request CSP nonces | [src/proxy.ts](file:///c:/Users/ELCOT/Downloads/traces%20web/src/proxy.ts), [src/app/layout.tsx](file:///c:/Users/ELCOT/Downloads/traces%20web/src/app/layout.tsx) |
| **Styling System** | Tailwind CSS `4.3.5` (`@tailwindcss/postcss`, `@theme inline`) with **Light Ivory Editorial** CSS variables (`theme/traces-palette`) in `globals.css` + WCAG 2.1 AA tests (`37/37` passing) | [src/styles/globals.css](file:///c:/Users/ELCOT/Downloads/traces%20web/src/styles/globals.css), [src/lib/contrast.ts](file:///c:/Users/ELCOT/Downloads/traces%20web/src/lib/contrast.ts) |
| **Data Storage** | Hybrid: Public pages (`/events`, `/events/[slug]`, `/schedule`, `/explore`, `/team`, `/faq`, `/sponsors`, `/gallery`, `/visit`) currently read static TS files in `src/data/*.ts`; `/leaderboard`, `/lookup`, `/register`, `/dashboard/*`, `/college-dashboard`, `/admin/*` query PostgreSQL via Drizzle ORM `0.45.4` | [src/data/](file:///c:/Users/ELCOT/Downloads/traces%20web/src/data/events.ts), [src/db/schema.ts](file:///c:/Users/ELCOT/Downloads/traces%20web/src/db/schema.ts) |
| **Database & Storage** | **Neon Postgres** (`@neondatabase/serverless` `1.2.2`, 18+ Drizzle tables, no Row Level Security policies active yet) + **Vercel Blob** (`@vercel/blob` `2.9.0`). Supabase env keys exist in `src/lib/env.ts` & `.env.example` as empty strings, unused at runtime | [src/db/index.ts](file:///c:/Users/ELCOT/Downloads/traces%20web/src/db/index.ts), `vercel env ls` |
| **Authentication & RBAC** | `better-auth` `1.7.30` (email+password, Drizzle adapter, cookie sessions) + custom `admin_roles` table; MFA & email allowlist not yet enforced; `/lookup` uses `TRACES27-XXXXX` + email verification | [src/lib/auth.ts](file:///c:/Users/ELCOT/Downloads/traces%20web/src/lib/auth.ts), [src/lib/rbac.ts](file:///c:/Users/ELCOT/Downloads/traces%20web/src/lib/rbac.ts) |
| **Registration & Payments** | External Google Form (`https://forms.gle/A482mAVn6yXdbnBt6`) in code fallback (`ENABLE_REGISTRATION=false`), **HOWEVER `ENABLE_REGISTRATION` is currently enabled in Vercel Production** routing Hero/Header CTAs to `/register` where `/api/registrations` writes directly without Razorpay payment verification or Turnstile | [src/app/api/registrations/route.ts](file:///c:/Users/ELCOT/Downloads/traces%20web/src/app/api/registrations/route.ts), [src/config/site.ts](file:///c:/Users/ELCOT/Downloads/traces%20web/src/config/site.ts) |
| **Env & Deployment** | Zod schema in `src/lib/env.ts`; Vercel project `traces-2027` (`https://traces-2027.vercel.app`) has `DATABASE_URL`, `BLOB_READ_WRITE_TOKEN`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `PASS_SIGNING_SECRET`, `NEXT_PUBLIC_SITE_URL`, and `ENABLE_REGISTRATION` configured | [src/lib/env.ts](file:///c:/Users/ELCOT/Downloads/traces%20web/src/lib/env.ts), [.env.example](file:///c:/Users/ELCOT/Downloads/traces%20web/.env.example) |
| **Security Package Check** | `npm audit` currently reports **8 vulnerabilities (4 moderate, 4 high, 0 critical)** | `npm audit --json` |

---

## 2. Live & Codebase Defect Reproduction (P0 Findings)

1. **(a) Rulebook URL fallback (`http://localhost:3000/events`) & missing env in Vercel**:
   - **Verified**: `NEXT_PUBLIC_RULEBOOK_URL` is absent in `vercel env ls` on Production. In [src/config/site.ts](file:///c:/Users/ELCOT/Downloads/traces%20web/src/config/site.ts#L74-L80) and [src/lib/env.ts](file:///c:/Users/ELCOT/Downloads/traces%20web/src/lib/env.ts#L15-L18), when `NEXT_PUBLIC_SITE_URL` is unset (local dev or unconfigured previews), `"Download Rulebook"` falls back to `http://localhost:3000/events`. On live production (`NEXT_PUBLIC_SITE_URL=https://traces-2027.vercel.app`), the QR card currently resolves `https://traces-2027.vercel.app/events` and renders `"Download Rulebook"` even when `NEXT_PUBLIC_RULEBOOK_URL` is unset instead of hiding with an empty state.
2. **(b) FAQ answers contradiction & collapsed initial state**:
   - **Verified**: On `https://traces-2027.vercel.app/faq` and [src/data/faq.ts](file:///c:/Users/ELCOT/Downloads/traces%20web/src/data/faq.ts#L31-L67), answers exist in DOM (`#eligibility` open by default; `#fee`, `#when-where`, `#how-to-register` hidden inside accordion panels until clicked), **contradicting L1** (`"The registration fee is ₹531 (Inclusive of GST · one fee for all events)"`), and the `Accommodation` & `Transportation` filter categories have zero FAQ entries.
3. **(c) QR placeholder fallback (`"Generating QR…"`)**:
   - **Verified**: Homepage SSR pre-computes QR data URLs (`initialDataUrl`), so live `https://traces-2027.vercel.app` had `0` instances of `"Generating QR…"` at SSR. However, `<QRCard>` without `initialDataUrl` (e.g., style guide) and `<DigitalPassCard>` render `"Generating QR…"` cleanly until dynamic import resolves, with no `<noscript>` static fallback link inside `<QRCard>`.
4. **(d) Contradictory `"one fee for all events"` copy & missing L1 Pricing Engine (HIGH)**:
   - **Reproduced Live**: Live `https://traces-2027.vercel.app` HTML contains `"one fee for all events"` **6 times on `/`** and **4 times on `/faq`**, plus matching strings in [site.ts](file:///c:/Users/ELCOT/Downloads/traces%20web/src/config/site.ts#L64-L66), [SiteHeader.tsx](file:///c:/Users/ELCOT/Downloads/traces%20web/src/components/layout/SiteHeader.tsx), [page.tsx](file:///c:/Users/ELCOT/Downloads/traces%20web/src/app/page.tsx#L427), [HospitalityTabsClient.tsx](file:///c:/Users/ELCOT/Downloads/traces%20web/src/components/hospitality/HospitalityTabsClient.tsx#L114), [RegisterWizardClient.tsx](file:///c:/Users/ELCOT/Downloads/traces%20web/src/components/register/RegisterWizardClient.tsx#L353), [events.ts](file:///c:/Users/ELCOT/Downloads/traces%20web/src/data/events.ts), and [schema.ts](file:///c:/Users/ELCOT/Downloads/traces%20web/src/db/schema.ts). `src/config/pricing.ts` (`53100 + max(0, n - 4) * 7900`) and `<FeeCalculator />` do not exist yet.
5. **(e) Countdown SSR placeholder flash (`--`)**:
   - **Reproduced Live**: Live `https://traces-2027.vercel.app` HTML renders **`4` `>--<` cells** (`DAYS`, `HRS`, `MIN`, `SEC`) in [Countdown.tsx](file:///c:/Users/ELCOT/Downloads/traces%20web/src/components/ui/Countdown.tsx#L77-L122) because `parts` initializes to `null` until `useEffect` mounts.
6. **Additional Architectural Deltas vs Locked Decisions (L1–L9)**:
   - **Production Registration Flag Safety (CRITICAL)**: `ENABLE_REGISTRATION` is enabled in Vercel Production before Razorpay/Turnstile/pricing/L3 IDs exist! **Immediate P1 action**: set `ENABLE_REGISTRATION=false` in Vercel Production so registration traffic safely routes to the Google Form (`https://forms.gle/A482mAVn6yXdbnBt6`) until P2–P3 pass testing.
   - **ID Format (L3)**: Current DB & code generate sequential `TRACES27-00001` via Postgres sequence ([participant-id.ts](file:///c:/Users/ELCOT/Downloads/traces%20web/src/lib/participant-id.ts)); L3 locks `TRACESTONE_27_<8 random digits>` via `crypto.randomInt(10_000_000, 100_000_000)` with `UNIQUE` retry.
   - **Lookup & No-Downloads Rule (L4)**: Current `/lookup` validates `Participant ID + Email` and exposes `<DigitalPassCard>` PNG/PDF downloads to participants. L4 requires **Participant ID + DOB only (no email)**, generic `"Details don't match"`, 5-attempt 15-min lockout, Turnstile, salted IP hash logs, signed 15-min `httpOnly` cookie, masked phone/no DOB returned, and **zero participant downloads of any kind** (downloads restricted strictly to Admin).
   - **Missing Legal Route**: `/legal/refund` does not exist yet (required by Razorpay before gateway onboarding).
   - **P4 Public Pages Not DB-Backed**: Events, Schedule, Explore, Team currently bypass Postgres (`src/data/*.ts`), preventing Admin mutations from reflecting publicly.
   - **P6 Dark Theme ("TRACES NIGHT") & Intro**: `master` currently runs the Light Ivory palette (`theme/traces-palette`); P6 requires transitioning all tokens/components to the TRACES NIGHT dark theme + 5s `ENABLE_INTRO` overlay (built last in P6).

---

## 3. Target Feature Inventory (Existing vs Planned P1–P7)

- **Preserved**: All public routes (`/`, `/events`, `/events/[slug]`, `/schedule`, `/explore`, `/leaderboard`, `/team`, `/hospitality`, `/proshows`, `/campus`, `/visit`, `/about`, `/faq`, `/sponsors`, `/gallery`, `/legal/*`, `/contact`), UN SDGs 4/5/8, Contact details (`+91 90032 14100`, `tracescultural@gmail.com`, `@tracescultural`), 22 seeded rulebooks/competitions, 25 schedule slots, nonce CSP, SEO/OG cards, and brand hygiene checks (`scripts/check-hygiene.mjs`).
- **Added / Upgraded**:
  - **P1**: Unified Supabase or Neon+RLS backend & SQL migrations (with RLS test suite), central Zod config + `src/config/pricing.ts`, Supabase/MFA allowlisted `/admin` auth middleware, full audit-logged normalized tables (`orders`, `payments`, `points_config`, `points_ledger`, `team_profiles`, `audit_log`, `consent_log`, `lookup_attempts`, `college_aliases`, `entitlement` / `source` / `dob` on `participants`).
  - **P2**: L1 integer-paise pricing + `<FeeCalculator/>`, Google Form copy cleanup (`"one fee"` removal), Razorpay TEST-mode order/verify/webhook idempotent checkout with 15-min capacity hold transactions, L3 `TRACESTONE_27_<8 random digits>` CSPRNG IDs, L2 legacy CSV importer (`entitlement = 'all_events'`), `/legal/refund`, Turnstile verification, auto 10 Jan deadline enforcement.
  - **P3**: ID+DOB `/lookup` with constant-time verify, 5-try 15-min lockout, `Cache-Control: no-store`, `noindex`, participant dashboard without downloads, Admin downloads (PDF/PNG ID cards, rosters, reconciliation mismatch reports) logged to `audit_log`, CSV/rulebook draft import queue, college alias merging.
  - **P4**: Fix defects (a)–(e) (countdown initial server calculation, FAQ sync, static QR fallback, env rulebook gating), unified DAL wiring Events / Schedule / Explore / Team / Home Participating Colleges to Postgres, Staff Coordinator Form-5 import pipeline, sticky mobile bar.
  - **P5**: Official points config + append-only `points_ledger` with reversals, tie-break (`T-3`) leaderboard, `ENABLE_LIVE_MODE` (auto from `2027-01-23 06:00 IST`) Happening Now / Up Next / ticker strips, offline-resilient IndexedDB staff check-in scanner.
  - **P6**: `COLOR_AUDIT` & TRACES NIGHT dark theme (`--night`, `--night-deep`, `--surface`, `--raised`, `--magenta #FF2D9B`, `--blue #4D63FF`, hero aurora + sparse embers, logo ivory shelf, print ivory override, night `next/og` + manifest + `theme-color`), plus 5-second `ENABLE_INTRO` cinematic overlay (built last, skippable, reduced-motion aware).
  - **P7 & P8**: DPDP 90-day retention & deletion queue, full SEO/JSON-LD `Offer` pricing update, load tests (deadline 48h surge simulation), Lighthouse mobile >= 90 across all 4 categories, Home first-load JS <= 200 KB gz, backups/runbooks (`/docs/SECURITY.md`, `/docs/RUNBOOK.md`, `/docs/CONTENT_GUIDE.md`), then optional stretch (P8) only after P0–P7 are green.

---

## 4. Schema Migration & Backend Strategy

Wait for **Owner Architecture Decision** cleanly documented in [DECISIONS.md](file:///c:/Users/ELCOT/Downloads/traces%20web/docs/DECISIONS.md):
- **Option A (Supabase Platform)**: Provision Supabase Postgres + Supabase Auth (with built-in MFA TOTP + native PostgREST/Postgres RLS policies + Supabase Storage), migrating the existing Drizzle schema cleanly into SQL migrations under `supabase/migrations/` and wiring typed server/user DAL helpers behind `src/lib/dal/`. Matches P1 ("Supabase Auth, allowlisted emails only, MFA enabled") natively.
- **Option B (Existing Neon Postgres + Neon RLS + Better Auth)**: Keep existing `traces-2027-db` Neon Postgres & Vercel Blob already provisioned in Vercel, enable PostgreSQL RLS (`ALTER TABLE ... ENABLE ROW LEVEL SECURITY`) with `SET LOCAL app.user_id` session claims inside Drizzle transactions, add 2FA/TOTP plugin + email allowlist to Better Auth.

In **either** option, the P1 schema migration plan preserves every existing table/record while adding:
1. `participants`: add `dob DATE`, `email TEXT NULLABLE`, `entitlement TEXT NOT NULL DEFAULT 'tiered' CHECK (entitlement IN ('tiered','all_events'))`, `source TEXT NOT NULL DEFAULT 'web' CHECK (source IN ('web','legacy_import'))`, `consent_version TEXT`, `consent_at TIMESTAMPTZ`; migrate `public_id` constraint for `TRACESTONE_27_\d{8}` alongside legacy transition support.
2. `colleges` & `college_aliases`: `canonical_name UNIQUE`, `status ('approved'|'pending')`, alias mapping (`alias_name UNIQUE -> college_id`).
3. `registrations` normalization (`UNIQUE(participant_id, event_id)`, `status IN ('registered','checked_in','participated','completed','absent','disqualified')`, `expires_at` hold).
4. New core financial/governance tables: `orders` (`amount_paise`, `currency`, `gateway_order_id UNIQUE`, `status`, `expires_at`, `draft_payload`), `payments` (`gateway_payment_id UNIQUE`, `gateway_event_id UNIQUE`, `order_id`, `status`), `points_config`, `points_ledger` (append-only, reversal entries), `team_profiles`, `admin_users` (`super_admin | coordinator | registration_staff | judge`), `audit_log`, `consent_log`, `lookup_attempts` (`public_id`, `ip_hash`, `success`, `at`).
5. Postgres RLS enabled on **every** table with automated Vitest RLS integration checks proving: anon cannot read PII/payments/orders; participants read only own rows; coordinators scoped to category; `service_role` never imported in `"use client"` modules.

---

## 5. Google Form Cutover Plan (Zero Downtime / Zero Re-Payment)

1. **Before P2 Launch (`ENABLE_REGISTRATION=false`)**: Ensure Vercel Production sets `ENABLE_REGISTRATION=false` immediately so public CTA buttons route strictly to Google Form `https://forms.gle/A482mAVn6yXdbnBt6` until P2–P3 TEST mode passes QA.
2. **Pre-Cutover Verification (Target ~20 Dec 2026)**: Deploy P1–P3 to Vercel Preview + Razorpay **TEST MODE**; complete end-to-end E2E checks (1–10 events pricing, capacity race lock, duplicate prevention, webhook idempotency, lookup lockout, admin CSV/PDF exports).
3. **Form Freeze & Cutoff (`PRICING_CUTOVER_AT`)**: Owner closes/freezes the Google Form, sets `PRICING_CUTOVER_AT` to the exact IST cutover timestamp, and exports the final Google Form CSV.
4. **Legacy Import & Verification (`entitlement='all_events'`)**: Run `/admin` CSV importer dry-run preview -> dedupe on `(mobile, dob, name)` -> commit with `source='legacy_import'`, `entitlement='all_events'`, payment status supplied by organiser, auto-assign permanent `TRACESTONE_27_XXXXXXXX` IDs -> export `"ID delivery list"` (`name, mobile, ID`) for organiser broadcast.
5. **Production Cutover (`ENABLE_REGISTRATION=true`, `ENABLE_PAYMENTS=true`)**: Flip `ENABLE_REGISTRATION=true` in Vercel Production + point Google Form description/auto-reply to `https://traces-2027.vercel.app/register`. Legacy registrants retain full all-events access with zero additional fee (L2).

---

## 6. Key Risks & Mitigations

| Risk | Mitigation |
|---|---|
| Double charges / webhook retries / browser close mid-checkout | 15-min atomic capacity hold (`orders.expires_at`), server-computed paise only, verified signature + webhook `gateway_event_id` idempotency, reconciliation report in `/admin` |
| Overbooking under last-48h surge | Conditional `UPDATE events` / transactional count lock inside DB transaction (`max_participants`), DB-backed or Upstash rate limiters, k6/autocannon load test in P7 |
| Participant PII leak via `/lookup` or public pages | Lookup returns no DOB/full phone, constant-time verify, salted IP hash logs, 5-try 15-min lockout, Turnstile, `Cache-Control: no-store`, zero participant file download endpoints |
| Accidental fake data or broken public pages during DB migration | Strict fallback-free empty states for unprovided media/results (`sponsors`, `gallery`, `leaderboard`), `check:brand` CI guard, seeded 22 competitions & 25 slots verified against `public/rulebooks/` |
| `npm audit` vulnerabilities (`8` moderate/high currently) | Resolve or upgrade affected dev/runtime packages safely in P1 before opening public checkout |

---

## 7. Owner Inputs Missing (`OWNER_TODO.md`)

All missing credentials, legal policies, cutover dates, media assets, and organiser confirmations are tracked in [OWNER_TODO.md](file:///c:/Users/ELCOT/Downloads/traces%20web/OWNER_TODO.md).
