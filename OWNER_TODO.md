# Owner Action Items (`OWNER_TODO.md`)

Everything below requires organiser input, credentials, artwork, or written confirmation before going live. No placeholder content will be invented or fabricated.

## 1. Architecture, Accounts & Hosting Decisions
- [x] **P1 Database & Auth Baseline Deployed (Neon Postgres + Better Auth TOTP MFA + PostgreSQL RLS)**: P1 migrations (`0001_p1_foundation.sql`, `0002_p1_rls.sql`) preserved existing Neon records (`participants: 1`, `events: 22`, `schedules: 25`, `faqs: 6`, `categories: 5`), enabled `FORCE ROW LEVEL SECURITY` via non-`BYPASSRLS` role `traces_app`, and enabled Better Auth TOTP MFA. (Confirm if Supabase migration is still desired post-fest, otherwise Neon RLS remains active.)
- [ ] **Hosting Plan Decision**: Note that **Vercel Free Hobby** prohibits commercial/paid-event usage (`₹531`/`₹79` Razorpay collection) and **Supabase Free** pauses after 7 days of inactivity — confirm upgrade path to Vercel Pro / Supabase Pro (or paid Neon plan) before production launch.
- [ ] **Admin Email Allowlist**: Supply the exact list of authorised email addresses and roles (`super_admin`, `coordinator`, `registration_staff`, `judge`) for `/admin` MFA access.
- [ ] **Turnstile & Upstash Credentials**: Supply Cloudflare Turnstile keys (`TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY`) and optional Upstash Redis (`UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`) + optional free-tier email provider credentials (e.g. Resend/Brevo) for optional-email receipts.
- [ ] **Production Feature Flag Audit**: Confirm setting `ENABLE_REGISTRATION=false` immediately in Vercel Production while P2–P3 payment & lookup security are built (currently set to `true` in production).

## 2. Payments, Pricing & Legal Policy (L1 / L2 / P2)
- [ ] **Razorpay Gateway Account & Keys**: Supply **TEST** keys first (`RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`), then **LIVE** keys only after TEST-mode approval.
- [ ] **GST Status & Invoice Wording**: Confirm `GST_INCLUSIVE=true|false` (controls appending `"(inclusive of GST)"` to fee copy) and official GST billing details if applicable.
- [ ] **Refund & Cancellation Policy Text**: Review and approve legal copy for `/legal/terms`, `/legal/privacy`, `/legal/refund` (required by payment gateways).
- [ ] **`MAX_EVENTS_PER_PARTICIPANT`**: Confirm maximum competitions one participant may select in an order (L1 config parameter) and confirm whether team events count against each member's personal limit/fee.
- [ ] **`PRICING_CUTOVER_AT` & Google Form Cutoff**: Supply the exact IST cutover timestamp (`YYYY-MM-DDTHH:mm:ss+05:30`) and export the final **existing Google Form responses CSV** for `entitlement = 'all_events'` legacy import (L2).

## 3. Content, Events, Rulebooks & Team (L6–L8 / P4–P6)
- [ ] **Master Events Data & Combined Rulebook PDF**: Supply `/data/rulebook.pdf` (if updating rules/capacities/timings beyond the existing 22 PDFs in `public/rulebooks/`) and confirm `NEXT_PUBLIC_RULEBOOK_URL` for the public rulebook destination (`SiteHeader`, `EventsExplorerClient`, and Home `QRCard` hide it gracefully until set).
- [ ] **Venues, Campus Photos & Map Coordinates**: Supply real TCE campus venue descriptions, photos, and verified `(map_x, map_y)` coordinates for `/explore` and `/explore/[slug]` map markers (unpopulated coordinates stay cleanly omitted).
- [ ] **Staff Coordinators Source (Google Form 5)**: Import and publish Google Form 5 CSV responses via Admin -> Team Import (`/api/admin/team-import`, whitelisted fields `name`, `designation`, `department`, `photoUrl`; staged unpublished by default) + confirm explicit consent before listing staff contacts on `/team`.
- [ ] **Student Coordinators Spelling & Designations (L8)**: Confirm exact names & titles (`Nagasivanan` / `Nagasivanathan S N`, `Jishnu` / `Jishnu Dev U K`, `"Student Coordinator"` vs `"Student Convener"` vs `"Students in Charge"`).
- [ ] **Association Name Spelling (L8)**: Confirm `"Shristhi Cultural Association"` vs poster emblem `"SHRISHTI"`.
- [ ] **Official Tagline (L6)**: Confirm keeping poster tagline `"Celebrate Culture, Create Memories"` vs `"Where Creativity Takes Flight"`.
- [ ] **WhatsApp Confirmation (L7)**: Confirm whether `+91 90032 14100` is active on WhatsApp before setting `contact.whatsapp.enabled = true`.
- [ ] **Verified Accreditation List (L8)**: Confirm all 9 claims (`NIRF 2025 Engineering 101–150`, `THE 2026 1501+`, `QS Asia 2026 1101–1200`, `NAAC A++ 3.56/4.00`, `NIRF 2025 Architecture 33rd`, `QCFI`, `NBA`, `5S Platinum`, `IIC`) before toggling `verified: true`.

## 4. Brand Artwork, Intro & Media (L9 / P6)
- [ ] **Official Logos (`/public/brand/`)**: Replace placeholder SVGs (`tce-logo.svg`, `shristhi-logo.svg`, accreditation badges) with approved PNG/SVG files.
- [ ] **Sponsors & Gallery Media**: Supply confirmed sponsor tiers/logos and approved festival photos/aftermovie links.
- [ ] **P6 Throne Character Intro Artwork & Rights**: Supply layered AVIF/WebP character/throne artwork (`<= 250 KB` first frame) in `/public/intro/` and confirm usage rights/consent (`ENABLE_INTRO`; currently defaults cleanly to geometric placeholder silhouette when disabled or unprovided).
- [ ] **Staging Pre-Prod Flag Toggle**: Confirm enabling `ENABLE_INTRO=true` in Preview/Production once `/public/intro/` throne artwork & consent are approved (defaulting `false` keeps `/` zero-overlay for regular visits while still testable via footer `"Replay intro"` when enabled).
