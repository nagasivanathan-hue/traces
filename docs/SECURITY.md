# TRACES '27 — Security & Privacy Architecture (`SECURITY.md`)

**Scope:** Official production platform architecture for **TRACES 2027** (`Shristhi Cultural Association`, Thiagarajar College of Engineering, Madurai).

---

## 1. Transport, Headers & Content Security Policy
- **Middleware / Proxy (`src/proxy.ts`)**: Generates a fresh per-request Base64 cryptographic `x-nonce` on SSR page responses (`Content-Security-Policy` uses `'nonce-...' 'strict-dynamic'`, zero `'unsafe-inline'` in `script-src`, explicit `frame-ancestors 'none'`, `base-uri 'self'`, `form-action 'self'`).
- **Response Security Headers (`next.config.ts`)**:
  - `Strict-Transport-Security: max-age=63072000; includeSubDomains; preload`
  - `X-Content-Type-Options: nosniff`
  - `X-Frame-Options: DENY`
  - `Referrer-Policy: strict-origin-when-cross-origin`
  - `Permissions-Policy: camera=(), microphone=(), geolocation=(), interest-cohort=()`
  - `poweredByHeader: false`
- **Admin Isolation (`src/proxy.ts`, `src/lib/admin-guard.ts`)**:
  - Unauthenticated calls to `/api/admin/*` fail early at middleware (`401` + `Cache-Control: no-store` + `X-Robots-Tag: noindex, nofollow, noarchive`).
  - Every admin handler additionally checks `requireAdminApiUser`, Better Auth session verification, `ADMIN_ALLOWLIST_EMAILS`, and TOTP MFA (`twoFactor()`).

---

## 2. Database Row Level Security (Postgres `FORCE ROW LEVEL SECURITY`)
- Migrations `drizzle/0002_p1_rls.sql`, `drizzle/0003_p5_leaderboard_snapshots.sql`, and `drizzle/0004_p7_dpdp_retention.sql` enforce **PostgreSQL RLS** (`FORCE ROW LEVEL SECURITY`) across every public table under a non-`BYPASSRLS` role (`traces_app`) executed cleanly inside `withRlsContext(...)` (`src/db/rls.ts`).
- `anon` callers can read only published catalog tables (`events`, `schedules`, `venues`, `categories`, `colleges` where `status='approved'`, `announcements` where `published=true`, `results` where `published=true`, `points_config`, `points_ledger`, `leaderboard_snapshots`, `team_profiles` where `is_public=true`, `sponsors`, `gallery`, `faqs`) and aggregate `get_college_participant_counts()` (zero PII).
- Direct `participants`, `orders`, `payments`, `audit_log`, `consent_log`, `lookup_attempts`, `deletion_requests`, and `user` reads are denied for `anon`.
- `points_ledger` enforces an append-only database trigger: corrections append reversing negative entries (`reverses_ledger_id`) rather than modifying or deleting rows.
- Verified automatically on every run via `src/db/__tests__/rls.test.ts`.

---

## 3. Registration, Payments & Anti-Automation
- **Retired Legacy Endpoint**: Unverified `POST /api/registrations` returns `410 GONE` (`ENDPOINT_RETIRED`); only `POST /api/registrations/order` -> `POST /api/registrations/verify` / `POST /api/webhooks/razorpay` are accepted.
- **Server-Recomputed Pricing (L1)**: `src/config/pricing.ts` (`53100 + max(0, n - 4) * 7900` integer paise); client totals are ignored.
- **Turnstile + Rate Limiting**: Public endpoints (`/api/lookup`, `/api/contact`, `/api/registrations/order`, `/api/registrations/verify`, `/api/privacy/deletion-request`) enforce Zod validation, `verifyTurnstileToken` when `TURNSTILE_SECRET_KEY` is configured, and PostgreSQL persistent rate limiting (`rate_limit_buckets`) with `Cache-Control: no-store`.
- **Payment Integrity**: Signature validation uses timing-safe HMAC-SHA256 verification on both checkout return (`/api/registrations/verify`) and webhook payloads (`POST /api/webhooks/razorpay`) with unique `gateway_event_id` idempotency. Card/UPI secrets never touch TRACES servers.
- **Grandfathering (L2) & CSPRNG IDs (L3)**: Permanent public IDs (`TRACESTONE_27_<8 random digits>`) are generated server-side via `crypto.randomInt(10_000_000, 100_000_000)` inside transactional `FOR UPDATE` capacity locks.

---

## 4. Lookup Security & Zero-Download Policy (L4)
- `/lookup` & `POST /api/lookup` verify **Participant ID + Date of Birth** via constant-time HMAC digests (`constantTimeMatchDob` + `crypto.timingSafeEqual`), return one generic error (`"Details don't match"`), lock out an ID for 15 minutes after 5 failed attempts (`lookup_attempts`), hash client IPs via salted HMAC (`IP_HASH_SALT`), and issue short-lived 15-minute signed `httpOnly` session cookies (`traces27_lookup_session`).
- Zero participant file downloads exist in UI or API; PDF/PNG exports live strictly under authenticated MFA `/api/admin/exports/*` routes and record every export to `audit_log`.

---

## 5. DPDP Act 2023 Compliance & Retention (`src/lib/dpdp.ts`, `scripts/dpdp-purge.mjs`)
- Minimal personal field collection with explicit versioned consent timestamps (`consent_log`, `CONSENT_VERSION="2027-v1"`).
- **Retention Window (`DATA_RETENTION_DAYS`, default `90`)**: Personal contact/DOB identifiers expire 90 days after fest completion (`2027-01-24T20:00:00+05:30` -> purge eligible after `2027-04-24 20:00 IST`).
- **Self-Serve Deletion Queue (`/legal/privacy` -> `POST /api/privacy/deletion-request`)**: Authenticated by Participant ID + DOB (same lockout & constant-time checks); queued in `deletion_requests` and reviewed/purged by `super_admin` (`GET/PATCH /api/admin/privacy` in `/admin`) or `npm run dpdp:purge -- --commit` (`scripts/dpdp-purge.mjs`), redacting PII while preserving financial/college points audit integrity.
- **Cookieless Analytics**: Only Vercel Analytics aggregate page views when hosted on Vercel; zero ad pixels or tracking cookies.
- **Secrets Hygiene**: Server secrets reside solely in `.env.local` / Vercel encrypted environment variables; enforced by `scripts/check-hygiene.mjs` client-import boundary scans and `npm audit --omit=dev` (`0` vulnerabilities).
