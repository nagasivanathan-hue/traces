# Owner Action Items (`OWNER_TODO.md`)

Everything listed here requires confirmation or real assets from the festival organising team before final launch. No content has been fabricated.

## Brand & Assets
- [ ] **Official Logos (`/public/brand/`)**: Replace the clearly marked placeholder SVGs in `public/brand/` with real PNG/SVG files (`tce-logo`, `shristhi-logo`, `nirf`, `the`, `qs`, `naac`, `qcfi`, `nba`, `5s`, `iic`). See `public/brand/README.md`.
- [ ] **Association Name Spelling**: Poster emblem reads `"SHRISHTI"`, while text copy reads `"Shristhi Cultural Association"` — confirm final spelling in `src/config/site.ts`.
- [ ] **Accreditations Verification**: Each entry in `siteConfig.accreditations` (`src/config/site.ts`) is `verified: false` and hidden in production until confirmed by TCE administration.

## Destinations & Contact
- [ ] **Poster QR Destination URLs**: Supply real `NEXT_PUBLIC_REGISTRATION_URL` and `NEXT_PUBLIC_RULEBOOK_URL` in environment variables.
- [ ] **WhatsApp Confirmation**: Confirm whether `+91 90032 14100` is active on WhatsApp before setting `siteConfig.contact.whatsapp.enabled = true`.
- [ ] **Enquiry Hours & Gate Info**: Confirm helpline hours and campus entry gate details (Phase A).

## Content & Data (Upcoming Phases)
- [ ] **Events, Rules & Prize Breakdown**: Supply confirmed event list, team sizes, rules, coordinator contacts, and prize breakdown (Phase A).
- [ ] **Schedule & Venue Mapping**: Supply Day 1 / Day 2 timings and campus zone coordinates (Phase A).
- [ ] **Sponsors, Organising Team & Gallery**: Supply sponsor tiers/logos, team member profiles/photos, and approved media photos (Phase A).
- [ ] **Legal & Tamil Copy Review**: Review Code of Conduct / Privacy / Terms templates (Phase A) and Tamil translations once enabled in Phase D.
- [ ] **Certificate Signature Image**: Supply official signatory PNG for Phase C certificates.
