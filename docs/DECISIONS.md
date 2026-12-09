# Architecture & Product Decisions (`DECISIONS.md`)

## 2026-12-09 — P0 Master Upgrade Inspection & Plan
1. **Backend Architecture Boundary (Neon + Drizzle + Better Auth vs Supabase)**: Inspected live production and codebase: the project currently has Neon Postgres (`DATABASE_URL`), Drizzle ORM (`src/db/schema.ts`), Better Auth (`src/lib/auth.ts`), and Vercel Blob (`BLOB_READ_WRITE_TOKEN`) provisioned on Vercel, while Supabase env keys exist unused in `.env.example` and `src/lib/env.ts`. Documented both options cleanly in `/docs/PLAN.md` and `/OWNER_TODO.md` before writing P1 migrations: either provision Supabase (Postgres + Auth MFA + native RLS) per P1, or enable PostgreSQL RLS + TOTP MFA + email allowlist directly on the existing Neon Postgres stack behind a unified `src/lib/dal/` layer.
2. **Production Registration Guard (`ENABLE_REGISTRATION`)**: Inspected live Vercel env and HTML: `ENABLE_REGISTRATION` is currently enabled in Vercel Production before Razorpay checkout, L1 tiered pricing (`53100 + max(0, n-4)*7900`), L3 random IDs (`TRACESTONE_27_XXXXXXXX`), or L4 DOB lookup are implemented. Recommended flipping `ENABLE_REGISTRATION=false` (routing to Google Form) immediately until P2–P3 pass TEST-mode verification.
3. **Locked Decisions Baseline**: All L1–L9 invariants (paise pricing, grandfathering, 8-digit CSPRNG IDs, ID+DOB zero-download lookup, admin-only points, official tagline/contacts/SDGs, immutable logos/QR patches) recorded in `/docs/PLAN.md` as non-negotiable acceptance gates across P1–P7.

## 2026-12-09 — Color Theme Migration (`theme/traces-palette`)
1. **Light Ivory Editorial Role Mapping**: Standardized all public and portal surfaces onto `--ivory` (`#FBF9F4`) / `--paper` (`#F3EFE6`) / `--surface-card` (`#FFFFFF`) with `--ink` (`#141A3C`) dark footer and translucent ivory navigation, passing `62/62` unit/contrast tests and `46/46` Playwright + `axe-core` tests. (Will transition strictly in **P6** to the `"TRACES NIGHT"` dark theme specification.)

## 2026-12-08 — Phase 0 & Phase A Audit Pass
1. **Tailwind CSS v4 `@theme inline` + CSS Custom Properties**: All design tokens defined in `src/styles/globals.css`.
2. **Single Source of Truth (`src/config/site.ts`)**: Brand facts, dates (`Asia/Kolkata`), SDGs, accreditations (`verified: false` guard), and contact surfaces enforced via `scripts/check-hygiene.mjs`.
3. **Security Headers & Nonce CSP (`next.config.ts`, `src/proxy.ts`)**: Per-request cryptographic nonce on SSR scripts and HSTS/nosniff/DENY headers.
