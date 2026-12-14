# TRACES '27 — Phase 0 Architecture & Schema Audit

**Date:** 2026-12-14  
**Scope:** Existing repository (`traces web`, deployed at `https://traces-2027.vercel.app`) + live Neon PostgreSQL schema inspection prior to Phase 1 implementation of the Digital Participant ID Card system and Private Admin QR Verification Portal.  
**Audit Method:** Direct inspection of source files (`package.json`, `next.config.ts`, `src/`, `drizzle/`, `scripts/`) and read-only SQL inspection against the live Neon PostgreSQL database (`public` & `neon_auth` schemas) plus `vercel env ls`.

---

## 1. Runtime Stack & Framework Versions

| Layer | Actual Observed Implementation | Prompt Assumption Check |
| :--- | :--- | :--- |
| **Framework** | Next.js `16.5.1` (App Router, React `19.3.1`, TypeScript `5.9.3`) | Matches ("Next.js App Router") |
| **Proxy / Edge Request Gate** | `src/proxy.ts` (Next.js 16 proxy convention; handles nonce CSP, route session cookie gating, `Cache-Control: no-store`, `X-Robots-Tag`) | Present & active |
| **Styling System** | Tailwind CSS v4 (`@import "tailwindcss";`) + `src/styles/globals.css` dark **TRACES LION** palette (`--night: #0F0808`, `--surface: #1E0D10`, `--raised: #2E1216`, `--maroon: #7A1020`, `--cream: #F6E7C8`, `--gold: #F5B642`, `--amber: #E39A2D`) | Existing design tokens intact |
| **Database Provider** | **Neon Serverless PostgreSQL** (`@neondatabase/serverless` `1.2.2`) + **Drizzle ORM** (`0.45.4`) with raw SQL migrations (`drizzle/0001`–`0005`) executed by `scripts/db-migrate.mjs` | **Contradiction:** Prompt assumes Supabase (`auth.users`, Supabase RLS JWT roles `anon`/`authenticated`, Supabase CLI) |
| **Authentication Provider** | **Better Auth** (`better-auth` `1.7.30`) with Drizzle adapter over `public.user` (`text` PK), `session`, `account`, `verification`, `two_factor` (TOTP plugin) + `ADMIN_ALLOWLIST_EMAILS` | **Contradiction:** Not Supabase Auth (`auth.users` UUID). Public registration for admin is already disabled only by UI omission; note Better Auth `emailAndPassword.enabled: true` default sign-up behavior must also be checked/blocked for non-allowlisted users |
| **File / Blob Storage** | **Vercel Blob** (`@vercel/blob` `2.9.0`, `BLOB_READ_WRITE_TOKEN` configured in Vercel + `.env.local`) and Neon S3 env vars (`AWS_*` in env). Supabase packages (`@supabase/supabase-js`, `@supabase/ssr`) are **not installed** | **Contradiction:** Prompt Phase 3 specifies a private Supabase Storage bucket `participant-photos` |
| **Installed Utilities** | `qrcode` `1.5.4`, `zod` `4.6.7`, `jsqr` `1.4.0`, `pdf-lib` `1.17.1`, `@vercel/analytics` `2.0.1` | Already installed (`qrcode`, `zod`). `qr-scanner`, `html-to-image`, `jspdf` are **not yet installed** |
| **Organization / Tagline (`src/config/site.ts`)** | `presentedBy: "Shristhi Cultural Association"`, `tagline: "Celebrate Culture, Create Memories"`, `secondaryTagline: "Where Creativity Takes Flight"` | Prompt defaults differ slightly (`"TCE Shrishti Association"`, `"Where Creativity Takes Flight"`) — both configurable via `siteConfig` |

---

## 2. Routing Structure Inventory (`src/app/`)

### Public Pages
- `/` (`page.tsx`) — Festival landing page
- `/events`, `/events/...` — 22 competitions across 5 clusters
- `/schedule`, `/explore`, `/leaderboard`, `/team`, `/hospitality`, `/proshows`, `/sponsors`, `/gallery`, `/faq`, `/about`, `/contact`, `/visit`, `/campus`, `/results`, `/legal/*`
- `/register` — 4-step registration wizard (`RegisterWizardClient.tsx`), feature-flagged via `ENABLE_NEW_REGISTRATION` / `ENABLE_REGISTRATION`
- `/lookup` — Participant Lookup Portal (Participant ID + DOB, HMAC-signed cookie, Turnstile, 5-failure lockout)
- `/login` — Staff + Participant unified login portal (`LoginClient.tsx`, Better Auth email+password + TOTP)
- `/dashboard`, `/dashboard/*`, `/profile`, `/portal` — Authenticated participant portal views
- **`/v/[token]` — Does NOT exist yet**

### Private Admin / Staff Routes Currently Present
- `/admin` (`src/app/admin/page.tsx`) — Full Admin Operations Console (tabs for Participants, Events, Results, Colleges, Legacy CSV Import, Reconciliation, Exports, Audit Log, Points Config)
- `/admin/scanner` (`src/app/admin/scanner/page.tsx`) — Event-Wise QR Check-In Scanner (writes to `attendance` & `event_registrations`)
- `/college-dashboard` — College coordinator portal
- **`/admin/scan`, `/admin/scans`, `/admin/admins`, `/admin/participants/[id]` — Do NOT exist yet**

### API Routes (`src/app/api/`)
- Auth: `/api/auth/[...all]` (Better Auth catch-all handler)
- Registration & Payments:
  - `POST /api/registrations/order` (creates Razorpay order + 15-min capacity hold in `orders`)
  - `POST /api/registrations/verify` (HMAC-SHA256 verification + `fulfillPaidOrder`)
  - `POST /api/webhooks/razorpay` (idempotent webhook fulfillment via `gateway_event_id`)
  - `POST /api/registrations` (returns `410 GONE` — intentionally retired)
- Participant Portal & Lookup:
  - `GET/POST/DELETE /api/lookup` (verifies ID + DOB, sets `traces27_lookup_session`, returns dashboard JSON + `DigitalPassData`)
  - `PATCH /api/dashboard/profile`, `POST /api/privacy/deletion-request`, `POST /api/contact`
- Existing Admin & Scanner APIs:
  - `/api/admin/{announcements,colleges,events,events/import,exports/card,exports/report,id-delivery,legacy-import,participants,points-config,privacy,reconciliation,results,settings,team-import}`
  - `/api/scanner/{roster,verify}` (authenticated QR/manual event **attendance** check-in)

---

## 3. Live PostgreSQL Schema, RLS, Triggers & Mapping

Inspected directly against the live Neon database (`public` and `neon_auth` schemas):
- **Extensions currently installed:** `plpgsql` (`1.0`), `pgcrypto` (`1.4`). **`pg_trgm` is NOT installed yet.**
- **Existing triggers on `public`:**
  - `event_registrations`: `trg_sync_event_registration_event_id` (`BEFORE INSERT OR UPDATE`, resolves `event_id` from `event_slug`).
  - `points_ledger`: `trg_points_ledger_append_only` (`BEFORE UPDATE OR DELETE`, raises exception).
- **RLS Model (`drizzle/0002_p1_rls.sql`, verified active + `FORCE ROW LEVEL SECURITY` on all 27 `public` tables):**
  - Every DB query runs inside `withRlsContext(...)` (`src/db/rls.ts`), which executes `SET LOCAL ROLE traces_app` (verified `rolbypassrls = false`) and transaction-local GUCs (`app.role`, `app.user_id`, `app.participant_id`, `app.category_slug`).
  - Helper functions in `public`: `traces_app_role()`, `traces_app_user_id()`, `traces_app_participant_id()`, `traces_app_category()`, `traces_is_admin()`, `traces_is_super_admin()`.

### Prompt Logical Name → Real Database Mapping

| Prompt Logical Name | Real Table & Key Columns (Live Neon Schema) | Live Row Count | Gap vs Prompt Spec |
| :--- | :--- | :---: | :--- |
| `participants` | `public.participants` (`id serial PK`, `participant_code text UNIQUE NOT NULL`, `public_id text UNIQUE`, `user_id text`, `full_name`, `email nullable`, `phone`, `dob date`, `college_id int FK`, `college_name`, `department`, `year_of_study`, `entitlement` [`tiered`\|`all_events`], `source` [`web`\|`legacy_import`], `profile_image_url`, `college_id_card_url`, `deleted_at`) | `1` | Missing `traces_id`, `is_active`, `deactivated_at`, `deactivation_reason`, `verification_status`, `register_number`, `photo_path`, and `traces_id` registry/triggers (`TR27-XXXXXX`) |
| `event_registrations` | `public.event_registrations` (`id serial PK`, `registration_id FK`, `participant_id FK`, `event_id uuid FK -> events(id)`, `event_slug FK -> events(slug)`, `team_id FK`, `status`) + `public.registrations` (`reg_code`, `leader_participant_id`, `selected_event_slugs jsonb`, `status`, `total_fee_inr`) | `0` (`event_registrations`), `1` (`registrations`) | Already normalized; `UNIQUE(participant_id, event_slug)` and `UNIQUE(participant_id, event_id)` exist |
| `events` | `public.events` (`slug PK`, `id uuid UNIQUE`, `category_slug`, `title`, `day`, `starts_at`, `ends_at`, `venue_id`, `max_participants`, `registration_open`, etc.) | `22` | Already populated |
| `colleges` | `public.colleges` (`id serial PK`, `name`, `canonical_name UNIQUE`, `city`, `state`, `verified bool`, `status` [`approved`\|`pending`]) | `1` | Matches; already creates `status='pending'` when submitted via "Other" |
| `payments` / registration status | `public.orders` (`id uuid PK`, `amount_paise`, `gateway_order_id UNIQUE`, `status`, `expires_at`, `draft_payload jsonb`, `participant_id`) + `public.payments` (`registration_id FK`, `order_id FK`, `amount_paise`, `gateway_payment_id UNIQUE`, `gateway_event_id UNIQUE`, `status`) + `public.registrations` (`status`) | `0` (`orders`), `1` (`payments`) | Payment status lives on `orders.status`, `payments.status`, and `registrations.status` (`pending`\|`paid`\|`verified`\|`failed`\|`refunded`), NOT a single column on `participants` |
| `qr_passes` (Existing Pass Table) | `public.qr_passes` (`id serial PK`, `pass_code`, `participant_id FK`, `registration_id FK`, `signed_payload` HMAC-SHA256 JSON, `status`, `issued_at`, `revoked_at`) | `1` | Prompt asks for `participant_qr_tokens` storing 24 random bytes (base64url) for `/v/[token]` URLs + revocation |
| `admin_users` | `public.admin_users` (`user_id text PK -> "user"(id)`, `email UNIQUE`, `role`, `assigned_category_slug`, `assigned_event_slug`, `active boolean`, `mfa_enforced boolean`, `granted_by_user_id`, `created_at`, `updated_at`) + legacy `public.admin_roles` | `0` | **Contradiction:** `user_id` is `text` -> `public."user"(id)`, NOT `uuid -> auth.users`; boolean column is named `active` (not `is_active`); existing `role` values are `super_admin`, `coordinator`, `registration_staff`, `judge`, `festival_admin`, `event_coordinator`, `registration_desk` (prompt expects `('super_admin','staff')` check constraint) |
| `admin_audit_log` | `public.audit_log` (`id`, `actor_user_id`, `actor_email`, `action`, `entity`, `entity_id`, `before_json`, `after_json`, `ip_hash`, `created_at`) + `public.audit_logs` | `0` (`audit_log`), `1` (`audit_logs`) | Existing `audit_log` + `recordAuditLog()` already implements this role (`before_json`/`after_json`, `entity`/`entity_id`) |
| `rate_limits` | `public.rate_limit_buckets` (`bucket_key PK`, `window_start`, `hit_count`, `locked_until`) + `public.lookup_attempts` (`public_id`, `ip_hash`, `success`, `attempted_at`) | `15` (`rate_limit_buckets`), `162` (`lookup_attempts`) | Existing `checkPersistentRateLimit` (`src/lib/rate-limit-db.ts`) already implements Postgres sliding/fixed bucket rate limiting |
| `traces_id_registry`, `participant_qr_tokens`, `qr_scan_log` | **Do not exist yet** | N/A | To be added in Phase 1 (additive, idempotent) |

> Note: Live DB currently contains **1 existing participant row, 1 registration, 1 payment, 1 qr_pass, 1 user, 1 account, 0 admin_users**. Any migration touching `participants` (`traces_id` backfill + `NOT NULL`) and `participant_qr_tokens` must preserve these existing records intact and run after `npm run db:backup` / staging verification.

---

## 4. Existing Registration, ID Generation, Lookup & Pass Architecture

1. **Pricing (`src/config/pricing.ts`):** `BASE_FEE_PAISE = 53100` (₹531) covers `INCLUDED_EVENTS = 4`, plus `EXTRA_EVENT_FEE_PAISE = 7900` (₹79) per additional event, strictly recomputed on the server inside `/api/registrations/order` and `fulfillPaidOrder()`.
2. **Order & Fulfillment (`src/app/api/registrations/order/route.ts`, `src/lib/registrations/fulfill.ts`):**
   - Step 1 -> Step 2 -> Step 3 calls `POST /api/registrations/order`, which enforces rate limit, registration deadline, schedule conflict detection, duplicate check (`assertNoDuplicateParticipant` matching `(phone, dob, lower(trim(fullName)))`), 15-minute capacity hold, and Razorpay order creation (`orders.draft_payload`).
   - Razorpay handler calls `POST /api/registrations/verify` (or Razorpay triggers `POST /api/webhooks/razorpay`). Both invoke `fulfillPaidOrder()`, which locks `orders FOR UPDATE`, resolves/creates pending `colleges`, allocates a CSPRNG ID `TRACESTONE_27_<8 digits>` (`allocateUniquePublicId` -> `participants.public_id` & `participant_code`), inserts `registrations`, `teams`, `team_members`, `event_registrations`, `payments`, `consent_log`, `qr_passes`, and `audit_log`.
   - **Important Finding on Duplicate / Incremental Registration:** Currently, `assertNoDuplicateParticipant(tx, phone, dob, fullName)` **throws `409 DUPLICATE_PARTICIPANT`**, blocking any already-registered participant from adding extra events or submitting the wizard again. Updating Step 1/Fulfillment to make registration idempotent and allow registering extra events for an existing participant requires an explicit business/pricing rule change (and impacts existing duplicate-prevention tests).
3. **Legacy ID Formats:**
   - Currently `participants.public_id` stores `TRACESTONE_27_<8 digits>` (`allocateUniquePublicId` in `src/lib/participant-id.ts`), and `participants.participant_code` stores either `TRACESTONE_27_<8 digits>` or legacy `TRACES27-XXXXX`.
4. **Lookup Session (`src/lib/lookup.ts`, `src/app/api/lookup/route.ts`):**
   - `POST /api/lookup` validates `participantId` + `dob`, checks persistent rate limits and lockout (`LOOKUP_MAX_FAILURES = 5`, `LOOKUP_LOCKOUT_MINUTES = 15`), verifies constant-time DOB match, sets `httpOnly` HMAC-signed cookie `traces27_lookup_session` (`TTL = 900s`, 15 min) with `Cache-Control: no-store` and `X-Robots-Tag: noindex, nofollow, noarchive`.
   - Returns participant summary + `DigitalPassCard` data (`pass.signedToken`).
5. **Existing Card & Export Components:**
   - `src/components/pass/DigitalPassCard.tsx`: Client view-only card currently labeled *"L4: participants receive zero file downloads"*. Renders a `qrcode` data URL encoding HMAC `pass.signedToken`.
   - `src/lib/admin/exports.ts` & `src/app/api/admin/exports/card/route.ts`: Server-side admin-only card exporter (`pdf-lib` PDF & custom bitmap PNG) gated by `requireAdminApiUser`.

---

## 5. Security Headers, Auth Middleware & Admin Guardrails

- **`next.config.ts` (`lines 18–41`) — CRITICAL CAMERA CONFLICT:**
  - Sets `Permissions-Policy: camera=(), microphone=(), geolocation=(), interest-cohort=()` on **all routes `/(.*)`**.
  - This explicitly disables `getUserMedia` camera access on `/admin/*`, blocking the prompt's `/admin/scan` camera QR scanner unless overridden with `camera=(self)` for `/admin/(.*)` (and existing `/admin/scanner` also benefits).
- **`src/proxy.ts`:**
  - Enforces strict nonce-based CSP (`script-src 'self' 'nonce-...' 'strict-dynamic' ...`), `img-src 'self' data: blob:` (important: external Vercel Blob image URLs would either need a same-origin `/api/.../photo` proxy or explicit CSP `img-src` allowance; serving private photos via authenticated/session-bound API proxy returning image bytes/data URL keeps `img-src 'self' data: blob:` intact and keeps storage strictly private!).
  - Checks Better Auth session cookie (`better-auth.session_token` / `__Secure-better-auth.session_token`) for `/admin`, `/admin/*`, `/college-dashboard`, `/api/admin/*`, `/api/scanner/*`, redirecting pages to `/login?next=...` and returning `401` JSON on APIs.
  - Note: Phase 2/5 expects `/admin/login` (currently login lives at `/login`).
- **`src/lib/auth.ts` & `src/lib/admin-guard.ts`:**
  - `getSessionUser()` calls `auth.api.getSession({ headers })` and joins `admin_users` (`active = true`) + legacy `admin_roles`.
  - `evaluateAdminAccess()` requires non-null user, authorized `adminRoles`, `isAllowlistedAdminEmail(email)` against `ADMIN_ALLOWLIST_EMAILS`, and `mfaSatisfied` (`twoFactorEnabled` when `ADMIN_REQUIRE_MFA` is true).
  - Session expiry currently uses Better Auth defaults (must verify explicit 30-min idle / 12-hour absolute timeout if required).

---

## 6. Environment Variables Inventory (Keys Only — Zero Values)

| Group | Set in Vercel (`vercel env ls`) & `.env.local` | Required by New Phases / Not Set Yet |
| :--- | :--- | :--- |
| **Database & Storage** | `DATABASE_URL`, `DATABASE_URL_UNPOOLED`, `PG*`, `POSTGRES_*`, `BLOB_READ_WRITE_TOKEN`, `AWS_*` (S3 endpoint/keys), `NEON_*` | `DIRECT_URL` (optional fallback to `DATABASE_URL`) |
| **Auth & Secrets** | `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `PASS_SIGNING_SECRET`, `VERCEL_OIDC_TOKEN` | `ADMIN_ALLOWLIST_EMAILS`, `LOOKUP_COOKIE_SECRET`, `IP_HASH_SALT`, `ADMIN_BOOTSTRAP_EMAIL` |
| **Flags & Public** | `ENABLE_REGISTRATION` (Vercel Production only), `NEXT_PUBLIC_SITE_URL` (Vercel Production only) | `ENABLE_NEW_REGISTRATION`, `ENABLE_PAYMENTS`, `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, `TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY` |

---

## 7. False or Contradicting Assumptions Requiring Decision Before Phase 1

Per Phase 0 instructions (*"Stop and report if any assumption below is false. Then proceed"*), the following prompt assumptions contradict the live codebase or prior locked decisions and require confirmation:

1. **Database, Auth & Storage Provider (Supabase vs. Neon + Better Auth + Vercel Blob):**
   - The prompt assumes Supabase (`auth.users(uuid)`, Supabase JWT RLS roles `anon`/`authenticated`, `@supabase/ssr`, and a private Supabase Storage bucket `participant-photos`).
   - **Reality:** The production site runs on **Neon Serverless PostgreSQL + Drizzle ORM + Better Auth (`public."user"` with `text` PK) + `@vercel/blob` (`BLOB_READ_WRITE_TOKEN`)**, with active `FORCE ROW LEVEL SECURITY` using `SET LOCAL ROLE traces_app` and transaction-local GUCs (`src/db/rls.ts`). Supabase SDKs are not installed and no Supabase project is provisioned.
   - **Proposed Resolution:** Implement Phase 1–6 natively on the existing **Neon + Drizzle + `traces_app` RLS + Better Auth** stack (referencing `public."user"(id text)` instead of `auth.users(uuid)`), and store private resized 3:4 participant photos in **Vercel Blob** (never exposed via direct unauthenticated URL if kept behind an admin/session-authenticated `/api/.../photo` server proxy, or encrypted/signed server proxy).

2. **Conflicting Prior Locked Rule (`L4`: Zero Participant Downloads) vs. New Phase 3/4 Card Downloads:**
   - The existing codebase (`DigitalPassCard.tsx`, `docs/AUDIT_2.md`, `LookupClient.tsx`) explicitly enforces `L4`: *"Participants get NO downloads of any kind (no PDF, PNG, ID card or certificate). Only admins download documents."*
   - **New Phase 3 & Phase 4** explicitly ask for Step 4 and Lookup to provide **Digital ID Card PNG & PDF downloads** and a **Photo Upload** option in Lookup for participants without a photo.
   - **Decision Needed:** Confirm enabling participant PNG/PDF ID card downloads + Lookup photo upload (superseding that clause of `L4` while keeping ID + DOB verification, 15m session, 5-attempt lockout, and admin-only server exports intact).

3. **Existing `admin_users` Schema, Legacy Roles & Existing `/admin/scanner` Attendance Flow:**
   - `public.admin_users` already exists with `user_id text`, `active boolean` (not `is_active`), `assigned_category_slug`, `assigned_event_slug`, `mfa_enforced`, and `ADMIN_ALLOWLIST_EMAILS` enforcement in `admin-guard.ts`. Roles in `src/lib/rbac.ts` and `0002_p1_rls.sql` include `super_admin`, `coordinator`, `registration_staff`, `judge`, `festival_admin`, `event_coordinator`, `registration_desk`, `college_coordinator` (whereas Phase 1 asks for `role check in ('super_admin','staff')` and `is_active`).
   - `/admin/scanner` (`/api/scanner/verify`) already exists and writes to `attendance`, whereas Phase 6/7 mandates `/admin/scan` + `/api/admin/verify` + `qr_scan_log` strictly for **verification only (never writing/modifying `attendance`)**.
   - **Proposed Resolution:** Extend existing `admin_users` additively (support `'staff'` alongside existing roles, map `active` or keep compatible columns, and decide whether `ADMIN_ALLOWLIST_EMAILS` continues to gate admins alongside the new `/admin/admins` DB table so DB-added staff work cleanly without redeploys). Keep existing `/admin/scanner` (`attendance`) untouched, and implement the new verification-only scanner at `/admin/scan` + `/api/admin/verify` + `qr_scan_log`.

4. **Idempotent / Incremental Event Registration vs. Duplicate Blocking (`assertNoDuplicateParticipant`) & Pricing:**
   - Phase 3 states *"registering extra events must attach `event_registrations` to the same participant and NEVER create a duplicate participant or a new ID."*
   - Currently `POST /api/registrations/order` and `fulfillPaidOrder()` reject matching `(phone, dob, fullName)` with `409 DUPLICATE_PARTICIPANT`. Also, adding extra events after registration intersects with tiered pricing (`₹531` for <=4 events vs `₹79` per extra event): e.g., if someone paid `₹531` for 2 events and later adds a 3rd/5th event, how should differential pricing be handled?
   - **Proposed Resolution / Decision Needed:** Either enforce exact differential pricing (`new_total_paise - already_paid_paise`) when attaching additional events for a confirmed registration (same participant ID preserved), or confirm how unpaid vs paid top-up registrations should behave (especially for Step 1's new mandatory photo upload vs already-registered participants).

5. **Image Validation / EXIF Stripping Without Unapproved Packages:**
   - The prompt forbids adding dependencies beyond `qrcode`, `qr-scanner`, `html-to-image`, `jspdf`, `zod` (justifying anything else in writing first).
   - Server-side magic-byte validation (JPEG/PNG/WebP headers) and EXIF metadata stripping can be implemented in pure TypeScript without `sharp` (JPEG APP1/APP13/COM segment stripping, PNG ancillary metadata chunk stripping keeping `IHDR`/`PLTE`/`IDAT`/`IEND` + CRC recalculation, WebP RIFF `EXIF`/`XMP ` chunk stripping), OR by installing `sharp` if approved. Pure TypeScript binary stripping adds zero dependencies and runs reliably on Node/Vercel serverless.

6. **Admin Login Route (`/login` vs `/admin/login`), Tagline & Association Name Defaults:**
   - Existing login lives at `/login` (linked by `proxy.ts` and `/admin`). Creating `/admin/login` (or aliasing `/admin/login` while keeping `/login`) avoids breaking existing links/tests.
   - `siteConfig` currently sets `presentedBy = "Shristhi Cultural Association"` and `tagline = "Celebrate Culture, Create Memories"` (`secondaryTagline = "Where Creativity Takes Flight"`). Confirm whether to keep existing `siteConfig` defaults (configurable in `src/config/site.ts`).
