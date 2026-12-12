# Owner Action Items (`OWNER_TODO.md`)

Everything below requires organiser input, credentials, artwork, or written confirmation before going live. No placeholder content will be invented or fabricated.

## 1. Accounts, Hosting & Security Decisions
- [ ] **Admin Email Allowlist (`ADMIN_ALLOWLIST_EMAILS`)**: Supply the exact list of authorised staff emails and roles (`super_admin`, `coordinator`, `registration_staff`, `judge`) for `/admin` TOTP MFA access (currently `0` rows in `admin_users` / `admin_roles`).
- [ ] **Production Secrets**: Confirm/set `LOOKUP_COOKIE_SECRET` (32+ chars), `IP_HASH_SALT`, `PASS_SIGNING_SECRET`, Cloudflare Turnstile (`TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY`), optional Upstash Redis (`UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`), and optional free-tier transactional email provider credentials (for optional-email receipts).
- [ ] **Hosting Plan Decision**: Note that **Vercel Free Hobby** is for non-commercial use only (`₹531`/`₹79` Razorpay collection) and **Supabase Free** pauses when inactive (currently using Neon Postgres + Vercel Blob). Confirm Vercel / DB hosting plan before production launch.

## 2. Payments, Pricing & Legal Policy (L1, L2, P2)
- [ ] **Razorpay Gateway Account & Keys**: Supply **TEST** keys first (`RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`), then **LIVE** keys only after TEST-mode QA approval.
- [ ] **GST Status & Invoice Details**: Confirm `GST_INCLUSIVE=true|false` (controls appending `"(inclusive of GST)"` to fee copy) and official GST billing details if applicable.
- [ ] **Legal Policy Review**: Review and approve owner-reviewed templates at `/legal/terms`, `/legal/privacy`, `/legal/refund`, `/legal/code-of-conduct` (required by payment gateways).
- [ ] **`MAX_EVENTS_PER_PARTICIPANT`**: Confirm maximum competitions one participant may select in an order (default `10`) and confirm team-event member fee counting rules.
- [ ] **`PRICING_CUTOVER_AT` & Google Form Export**: Supply exact IST cutover timestamp (`YYYY-MM-DDTHH:mm:ss+05:30`) and export final **Google Form responses CSV** for `entitlement = 'all_events'` legacy import (L2).

## 3. Content, Events, Venues & Team (L6–L8, L10, P4)
- [ ] **Registration Deadline Confirmation (`REGISTRATION_DEADLINE_AT`)**: Confirm whether registrations close on **`JAN 15, 2027`** (`2027-01-15T23:59:59+05:30`, current owner update) or **`JAN 10, 2027`** as printed on the poster.
- [ ] **Events Data & Combined Rulebook PDF**: Supply `/data/rulebook.pdf` (if updating beyond the 22 PDFs in `public/rulebooks/`), supply coordinator contacts for the 6 events without listed contacts (`solo-singing`, `group-singing`, `instrumentals`, `movie-verse`, `the-literary-escape-room`, `the-word-rush`), and optionally compress `solo-singing.pdf`, `group-singing.pdf`, and `instrumentals.pdf` (~4.1 MB each).
- [ ] **Unverified FAQ Facts (`siteConfig.faqPolicies`)**: Confirm `"open to college students across India"`, `"Valid college ID cards must be carried"`, and Day 1 check-in time/location (`"08:30 AM at the College Entrance"`) before flipping `verified: true`.
- [ ] **Venues, Photos & Map Coordinates**: Supply campus venue descriptions, photos, and verified `(map_x, map_y)` coordinates for `/explore` interactive campus map (never invented).
- [ ] **Google Form 5 Export & Coordinator Consent (L10)**: Supply Google Form 5 export for Faculty/Staff & Student Coordinators, confirm exact names/designations (`Nagasivanathan S N`, `Jishnu Dev U K`, `Dr. P. M. Devie`, `Dr. C. Vignesh`), and confirm consent before listing contact details on `/team`.
- [ ] **Association Name Spelling (L8)**: Confirm `"Shristhi Cultural Association"` vs poster emblem `"SHRISHTI"`.
- [ ] **Official Tagline Confirmation (L6)**: Confirm keeping `"Celebrate Culture, Create Memories"` and dropping `"Where Creativity Takes Flight"`.
- [ ] **WhatsApp Confirmation (L7)**: Confirm whether `+91 90032 14100` is active on WhatsApp before setting `contact.whatsapp.enabled = true`.
- [ ] **Verified Accreditation List (L8)**: Confirm all 9 claims (`NIRF 2025 Engineering 101–150`, `THE 2026 1501+`, `QS Asia 2026 1101–1200`, `NAAC A++ 3.56/4.00`, `NIRF 2025 Architecture 33rd`, `QCFI Education Sector Award`, `NBA`, `5S Platinum`, `Institution's Innovation Council`) before flipping `verified: true`.

## 4. Mascot System, Brand Wordmark & Cinematic Intro (L9, P6)
- [ ] **Mascot Cutouts (`/public/mascot/`, `<= 250 KB` each, transparent background)**: Supply `full.webp`, `head.webp`, `turn-front.webp`, `turn-34.webp`, `turn-back.webp`, `expr-1.webp`..`expr-6.webp`, and `icon-*.svg` (never cropped from `/reference/traces_character.jpeg`).
- [ ] **Mascot Name & Artwork Rights**: Confirm official mascot name for `src/config/mascot.ts` (`name: null` until supplied) and confirm usage rights for the mascot & throne artwork.
- [ ] **Lion Wordmark & `BRAND_WORDMARK` Decision**: Supply `/public/brand/traces-wordmark-lion.png` and confirm `BRAND_WORDMARK` (`'poster'` default using `/brand/traces-logo.png` vs `'lion'`).
- [ ] **Cinematic Intro Art (`/public/intro/`, `<= 250 KB` first frame)**: Supply `/public/intro/scene.webp` (ruined temple hall backdrop) and `/public/intro/lion-throne.webp` (alpha seated lion on throne) and confirm enabling `ENABLE_INTRO=true`.
- [ ] **Official Brand & Institutional Logos (`/public/brand/`)**: Replace placeholder SVGs (`tce-logo.svg`, `shristhi-logo.svg`, accreditation badges) with official logo files.
- [ ] **Sponsors & Gallery Media**: Supply confirmed sponsor tiers/logos and approved festival photographs.
