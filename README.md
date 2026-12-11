# TRACES '27 — Official Festival Platform

Official intercollegiate cultural festival platform for **TRACES '27 — A National Level Cultural Fest**, presented by **Shristhi Cultural Association** at **Thiagarajar College of Engineering (TCE), Madurai** (`23 & 24 January 2027`, deadline `10 January 2027 IST`).

---

## Core Architecture
- **Framework**: Next.js `16.5.1` (App Router + Proxy CSP Nonces), React `19.3.1`, TypeScript (`strict`)
- **Theme & Mascot**: **TRACES LION** warm obsidian & burgundy dark aesthetic (`#0F0808` / `#1E0D10` / `#2E1216` / `#7A1020` / `#E39A2D` / `#F5B642` / `#F6E7C8`), crisp Cream Logo Shelves, Print Cream overrides (`@media print`), WCAG 2.1 AA contrast assertions, state-mapped `<Mascot />` system, amber `<PawPrint />` cursor trail, and opt-out `ENABLE_INTRO` ruined-temple overlay ([src/styles/globals.css](file:///c:/Users/ELCOT/Downloads/traces%20web/src/styles/globals.css), [src/lib/contrast.ts](file:///c:/Users/ELCOT/Downloads/traces%20web/src/lib/contrast.ts))
- **Database & RLS**: Neon Postgres (`@neondatabase/serverless`) + Drizzle ORM (`src/db/schema.ts`) + PostgreSQL `FORCE ROW LEVEL SECURITY` via non-`BYPASSRLS` role `traces_app` (`drizzle/0001`–`0004`)
- **Auth & Security**: Better Auth with mandatory TOTP MFA (`ADMIN_ALLOWLIST_EMAILS`), Turnstile verification, persistent Postgres rate limiting (`rate_limit_buckets`), strict Zod validation, timing-safe Razorpay HMAC verification, DPDP Act 2023 retention & erasure queue (`/legal/privacy`)
- **Pricing & IDs**: Centralized paise arithmetic (`src/config/pricing.ts`: ₹531 for up to 4 events, +₹79 per extra event; grandfathered `all_events` legacy pass) and CSPRNG Participant IDs (`TRACESTONE_27_XXXXXXXX`)

---

## Quick Start

```bash
cp .env.example .env.local
npm install
npm run db:migrate
npm run db:seed
npm run dev
```

Open `http://localhost:3000`.

---

## Verification & Operations Scripts

```bash
# Brand, contact literal, and server-secret boundary checks
npm run check:brand

# Static & unit checks
npm run typecheck
npm run lint
npm test                # Vitest (includes Postgres RLS & WCAG AA contrast tests)

# Build & bundle analysis
npm run build
npm run analyze

# End-to-end Playwright + axe-core + DPDP + SEO checks
npm run test:e2e

# Operational utilities
npm run db:backup       # Compressed logical JSON backup to .backups/
npm run dpdp:purge      # Dry-run check of DPDP 90-day retention & erasure queue
npm run test:load       # Last-48h concurrent surge load harness
```

---

## Documentation Index
- [docs/PLAN.md](file:///c:/Users/ELCOT/Downloads/traces%20web/docs/PLAN.md) — Master upgrade plan & Google Form cutover runbook
- [docs/SECURITY.md](file:///c:/Users/ELCOT/Downloads/traces%20web/docs/SECURITY.md) — CSP, headers, Postgres RLS, lookup lockout, Razorpay & DPDP Act 2023 design
- [docs/RUNBOOK.md](file:///c:/Users/ELCOT/Downloads/traces%20web/docs/RUNBOOK.md) — Event-day offline check-in, gateway reconciliation, maintenance mode & backups
- [docs/CONTENT_GUIDE.md](file:///c:/Users/ELCOT/Downloads/traces%20web/docs/CONTENT_GUIDE.md) — Organiser admin guide (events, schedule, results, team CSV, legacy import)
- [docs/THEME.md](file:///c:/Users/ELCOT/Downloads/traces%20web/docs/THEME.md) — TRACES NIGHT color tokens, role mapping & L9 exemptions
- [docs/DECISIONS.md](file:///c:/Users/ELCOT/Downloads/traces%20web/docs/DECISIONS.md) — Architectural decision log (`P0`–`P7`)
- [OWNER_TODO.md](file:///c:/Users/ELCOT/Downloads/traces%20web/OWNER_TODO.md) — Remaining owner credentials, legal copy & media confirmations
