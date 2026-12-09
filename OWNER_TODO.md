# Owner Action Items (`OWNER_TODO.md`)

Everything listed here requires confirmation or real assets from the festival organising team before final launch. No content has been fabricated.

## Brand & Assets
- [ ] **Official Logos (`/public/brand/`)**: Replace the clearly marked placeholder SVGs in `public/brand/` with real PNG/SVG files (`tce-logo`, `shristhi-logo`, `nirf`, `the`, `qs`, `naac`, `qcfi`, `nba`, `5s`, `iic`). See `public/brand/README.md`.
- [ ] **Association Name Spelling**: Poster emblem reads `"SHRISHTI"`, while text copy reads `"Shristhi Cultural Association"` — confirm final spelling in `src/config/site.ts`.
- [ ] **Accreditations Verification**: Each entry in `siteConfig.accreditations` (`src/config/site.ts`) is `verified: false` and hidden in production until confirmed by TCE administration.

## Destinations & Contact
- [x] **Registration URL & Fee**: Configured `https://forms.gle/A482mAVn6yXdbnBt6` and `₹531` (inclusive of GST). Confirm `NEXT_PUBLIC_RULEBOOK_URL` if a single combined PDF replaces `/events`.
- [ ] **WhatsApp Confirmation**: Confirm whether `+91 90032 14100` is active on WhatsApp before setting `siteConfig.contact.whatsapp.enabled = true`.
- [ ] **Enquiry Hours & Gate Info**: Confirm helpline hours and campus entry gate details beyond `08:30 – 10:00 AM` registration at College Entrance.

## Deployment & Environments
- [ ] **Vercel Production Env (`NEXT_PUBLIC_SITE_URL`)**: Set `NEXT_PUBLIC_SITE_URL=https://traces-2027.vercel.app` (or custom domain) in Vercel Environment Variables and confirm Deployment Protection (`ssoProtection`) visibility before public launch.

## Content & Data (Upcoming Phases)
- [x] **Events, Rules & Rulebooks**: Populated 22 competitions and 22 official PDF rulebooks under `public/rulebooks/` from the official festival bundle. Supply remaining coordinator phone numbers and prize breakdown per event if applicable.
- [x] **Schedule**: Populated 25 Day 1 / Day 2 slots with timings and venues (`KS Auditorium`, `KK Auditorium`, `Open Auditorium`, seminar halls, `A/B Halls`).
- [ ] **Campus Map Coordinates & Sponsors / Gallery**: Supply sponsor tiers/logos, campus zone coordinates, and approved media photos.
- [x] **Organising Team (Core Leads)**: Populated Faculty Coordinators and Students in Charge; supply portrait photos and remaining committee profiles if desired.
- [ ] **Legal & Tamil Copy Review**: Review Code of Conduct / Privacy / Terms templates (Phase A) and Tamil translations once enabled in Phase D.
- [ ] **Certificate Signature Image**: Supply official signatory PNG for Phase C certificates.
