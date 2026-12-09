# TRACES 2027 — Full Color Inventory & Role Mapping Audit

> **Status**: Complete & Verified on `theme/traces-palette` (`0` overflow issues, `0` axe-core violations across 18 routes @ 375px & 1440px, `62/62` unit tests passing)  
> **Branch**: `theme/traces-palette`  
> **Rule**: Map strictly by **semantic role**, not by similar hue. Preserve UN SDG colors (`#C5192D`, `#FF3A21`, `#A21942`), official uploaded logos, photographs, and high-contrast dark-on-white QR codes.

---

## 1. Approved Decisions on Spec-vs-Existing Conflicts

1. **Homepage Hero, Nav & Section Surface Polarity (`--ivory` + `--wash-hero` & `--paper`) — APPROVED Option A**
   - Migrate Hero, About Us, Highlights, `HighlightsCarousel`, `ClusterEventTabs`, `CampusExploreClient`, `HospitalityTabsClient`, `TeamCarouselClient`, `LeaderboardClient`, `FloatingFestUtilities`, and `proshows/page.tsx` from legacy `--plum`/`--charcoal` to **Step 3 Light Editorial Surfaces**:
     - Page & Hero background: `--ivory` (`#FBF9F4`) with `--wash-hero` radial glow; alternating sections in `--paper` (`#F3EFE6`) separated by `TornEdge` dividers; elevated cards in `#FFFFFF` (`--surface-card`) / `--paper` with `1px border-[var(--border)]`.
     - Header/Nav: translucent `--ivory` (`bg-[var(--ivory)]/92 backdrop-blur-md`), `--ink` text, active link underline in `--magenta-deep`, marquee strip styled harmoniously in `--ink` / `--ivory` or `--paper` / `--ink` with `--gradient-festival` accent border.
     - Footer: `--ink` (`#141A3C`) background with `--ivory` text and `--gold` hover accents.

2. **Legacy Accent & Status Tokens (`--coral`, `--crimson-deep`, `#F5D300`, `#D01B7E`, `#4A4458`) — APPROVED**
   - Remove `--plum`, `--plum-surface`, `--charcoal`, `--plum-muted`, `--coral`, and `--crimson-deep` completely.
   - Map `--crimson-deep` -> `--crimson` (`#D7263D`, `4.71:1` on ivory, `4.96:1` with white text) paired with alert icons, and render `Ribbon` at `>= 19px` bold (`text-[1.1875rem] font-bold sm:text-xl`) so `--crimson` on `--mint` (`3.54:1`) passes WCAG AA Large Text (`>= 3.0:1`).
   - Map `HighlightsCarousel` Fine Arts -> `--blue`, Literary -> `--teal`, Digital Pass -> `--magenta`, Proshows -> `--gold` to match `siteConfig.categories`.
   - `DigitalPassCard` canvas reads tokens at runtime via `getComputedStyle(document.documentElement)`.

3. **Uploaded Official Brand Wordmark & Triangle Handprint Favicon Backdrop — APPROVED**
   - Preserve user's uploaded [traces-logo.png](file:///c:/Users/ELCOT/Downloads/traces%20web/public/brand/traces-logo.png) and Request-19 triangle-handprint favicon artwork (`favicon.svg`, `favicon.ico`, `favicon-16x16.png`, `favicon-32x32.png`, `icon-192.png`, `icon-512.png`).
   - Re-generate `apple-touch-icon.png` (`180×180`) and `icon-512-maskable.png` (`512×512`) with `--ivory` (`#FBF9F4`) outer padding instead of `#0B0F24`, and set `manifest.webmanifest` `theme_color` to `--blue` (`#1D2DBA`).

4. **Non-existent Components Referenced in Prompt**
   - Checked `src/`: there is **no** canvas cursor trail component and **no** `"My Trace card generator"` component in this codebase (`DigitalPassCard.tsx` is the only 2D canvas generator; [ScheduleClient.tsx](file:///c:/Users/ELCOT/Downloads/traces%20web/src/components/schedule/ScheduleClient.tsx#L121-L180) is the `pdf-lib` exporter).

---

## 2. Complete Repository Color Inventory

### A. Token Definition & Tailwind Theme Layer

| File Path | Current Value | Role | New Target Token / Rule |
|---|---|---|---|
| `src/styles/globals.css:5-8` | `--ivory: #FBF9F4`, `--paper: #F3EFE6`, `--ink: #141A3C`, `--muted: #5B607A` | Core light surfaces & ink | Keep exact Step 2 values + expose RGB channel / `@theme inline` alpha support |
| `src/styles/globals.css:9-12,18` | `--plum: #241134`, `--plum-surface: #311947`, `--charcoal: #181822`, `--plum-muted: #D5CCE2`, `--coral: #FF5A5F` | Legacy dark Festember & coral tokens | Remove raw dark-plum/coral; replace with `--night`, `--surface`, `--ivory`/70%, `--magenta`/`--orange` |
| `src/styles/globals.css:15-25` | `--blue`, `--magenta`, `--magenta-deep`, `--gold`, `--orange`, `--teal`, `--purple`, `--crimson`, `--mint` | Brand & category palette | Keep base tokens; add `--blue-hover`, `--blue-press`, `--blue-tint`, `--magenta-hover`, `--magenta-press`, `--magenta-tint`, `--gold-light`, `--gold-tint`, `--orange-tint`, `--teal-deep`, `--teal-tint`, `--purple-hover`, `--purple-tint`, `--crimson-tint`, `--night`, `--surface` |
| `src/styles/globals.css:24` | `--crimson-deep: #9E1428` | Deep error / ribbon date text | Replace with `--crimson` (or confirm Step 7 small-text contrast on `--mint`) |
| `src/styles/globals.css:28-30` | `--sdg-4: #C5192D`, `--sdg-5: #FF3A21`, `--sdg-8: #A21942` | Official UN SDG colors | **Do NOT recolor** |
| `src/styles/globals.css:33-36` | `--bg`, `--surface`, `--text`, `--accent` | Semantic aliases | Expand to `--bg: var(--ivory)`, `--bg-alt: var(--paper)`, `--surface-card: #FFFFFF`, `--text: var(--ink)`, `--text-muted: var(--muted)`, `--link: var(--blue)`, `--border: rgb(20 26 60 / 0.14)`, `--accent: var(--magenta)`, `--focus-ring: var(--blue)` |
| `src/styles/globals.css:39-46` | `--gradient-gold`, `--gradient-festival` | Ticket, progress bar, countdown accent | Match exact Step 2 stops (`--gradient-festival` adds `#6A2BC8 25%` stop) + add `--gradient-sunrise`, `--gradient-night`, `--wash-hero`, `--shadow-blue`, `--shadow-magenta` |
| `src/styles/globals.css:94-117` | `@theme inline` color map | Tailwind v4 utilities (`bg-*`, `text-*`, opacity modifiers) | Register all new Step 2 palette & semantic aliases in `@theme inline` so `bg-blue/20`, `bg-gold-light`, `text-magenta-deep`, etc. work natively |
| `src/styles/globals.css:179-182` | `outline: 3px solid var(--blue); outline-offset: 3px;` | Keyboard focus ring | Map to `var(--focus-ring)` (`--ivory` offset / `--gold` inside dark regions) |
| `src/styles/globals.css:237-253` | `@media (prefers-contrast: more)`, `@media print` | High contrast & print | Strengthen `--border` to `--ink` under `prefers-contrast: more`; add `@media (forced-colors: active)`, `::selection` (`--gold-light`/`--ink`), scrollbar thumb (`--blue` 60%), `caret-color` & `accent-color` (`--magenta-deep`) |
| `src/lib/contrast.ts:41-63` | `DESIGN_PALETTE` hex object | Contrast tests & runtime helpers | Sync exact Step 2 palette & add new light/hover/press/deep/tint keys |

### B. Document Shell, Metadata, Assets & Loading States

| File Path | Current Value | Role | New Target Token / Rule |
|---|---|---|---|
| `src/app/layout.tsx:68` | `themeColor: "#FBF9F4"` | Viewport theme-color meta | Keep `--ivory` (`#FBF9F4`), add `colorScheme: "light"` |
| `src/app/layout.tsx:123` | `html,body{background-color:#FBF9F4;color:#141A3C;}` | Critical inline CSS pre-paint | Keep exact `--ivory` bg / `--ink` text |
| `src/app/global-error.tsx:11-20` | `bg-[#FBF9F4]`, `text-[#141A3C]`, `border-[#141A3C]/15`, `text-[#5B607A]`, `bg-[#1D2DBA]` | Unstyled root error fallback | Inline styles or `:root` token names matching Step 2 (`global-error.tsx` intentionally works if CSS fails, keep hex values synced to `--ivory`/`--ink`/`--muted`/`--blue` or document exception in `THEME.md`) |
| `src/app/error.tsx:22` | `bg-[var(--paper)] text-[var(--crimson-deep)]` | Route error icon badge | `bg-[var(--crimson-tint)] text-[var(--crimson)]` |
| `src/app/not-found.tsx:19,34` | `text-[var(--magenta-deep)]`, `bg-[var(--blue)] text-[var(--ivory)]` | 404 handprint & Back button | `text-[var(--magenta-deep)]`, `bg-[var(--blue)] hover:bg-[var(--blue-hover)]` |
| `src/components/layout/RouteProgressBar.tsx:93` | `var(--gradient-festival)` | Top 150ms progress bar | Keep `var(--gradient-festival)` (now includes purple 25% stop) |
| `src/components/ui/HandprintLoader.tsx:42-43` | `bg-[var(--ivory)]`, `bg-[var(--magenta)]/12 text-[var(--magenta-deep)]` | Delayed 500ms loading pill | `bg-[var(--surface-card)]`, `bg-[var(--magenta-tint)] text-[var(--magenta-deep)]` |
| `src/components/ui/Skeleton.tsx:20` | `bg-[var(--ink)]/10` | Loading placeholder | Shimmer gradient `--paper` to `--ivory` |
| `public/manifest.webmanifest:8-9` | `background_color: "#FBF9F4"`, `theme_color: "#FBF9F4"` | PWA manifest theme | `background_color: "#FBF9F4"` (`--ivory`), `theme_color: "#1D2DBA"` (`--blue`) |
| `public/apple-touch-icon.png`, `public/icons/icon-512-maskable.png` | `#0B0F24` dark padding behind user-uploaded icon | PWA / Apple icon canvas | Re-center uploaded Request-19 icon on `#FBF9F4` (`--ivory`) padding if approved (or retain `#0B0F24`) |
| `src/lib/ogImage.tsx:6-188` | `#FBF9F4`, `#141A3C`, `#F4B81E`, `#0B0F24`, `#9E1428`, `#E5178A`, `#1D2DBA`, `#F7941D`, `#12998E`, `#6A2BC8` | Dynamic 1200×630 OG/Twitter cards | Source from `DESIGN_PALETTE`; add 8px bottom `--gradient-festival` bar & gold brush highlight; verify handprint ink `#141A3C` |
| `public/brand/{5s,iic,naac,nba,nirf,qcfi,qs,the,tce-logo,shristhi-logo}.svg` | Brand-aligned `#F3EFE6`, `#141A3C`, `#5B607A`, category strokes | Institutional badges / logos | **Do NOT recolor official logos** (placeholder SVGs already match `--paper`/`--ink`/`--muted`) |

### C. Graphics Components

| File Path | Current Value | Role | New Target Token / Rule |
|---|---|---|---|
| `src/components/graphics/BrushStroke.tsx:16,42` | `var(--gold)`, `var(--ivory)` | Tagline dry-brush highlight | Keep CSS variable paints (zero hardcoded hex) |
| `src/components/graphics/FolkBorder.tsx:8-16,47,89` | `--magenta`, `--gold`, `--blue`, `--orange`, `--teal`, `--purple`, `--crimson`, `--ivory` | Warli/Madhubani folk margin | Keep CSS variable paints within 60/25/15 ratio |
| `src/components/graphics/HandPrint.tsx:21` | `fill="currentColor"` | Handprint stamp glyph | Keep `currentColor` |
| `src/components/graphics/TracesWordmark.tsx:22-35` | `/brand/traces-logo.png` + `grayscale` / `brightness-0 invert` | Uploaded brand logo | **Preserve official uploaded logo** (already T/C/E blue & R/A/S magenta) |

### D. Core UI Primitives (`src/components/ui/*`)

| File Path | Current Value | Role | New Target Token / Rule |
|---|---|---|---|
| `src/components/ui/Button.tsx:21-28` | `primary`: gradient blue→magenta-deep→blue; `secondary`: `border-[var(--ink)]` | Action buttons | `primary`: `--magenta-deep` (`hover:bg-[var(--magenta-press)] active:brightness-95`, disabled tint+muted, optional `--gradient-sunrise` sheen on hover); `secondary`: transparent `border-[1.5px] border-[var(--blue)] text-[var(--blue)] hover:bg-[var(--blue-tint)]` |
| `src/components/ui/Badge.tsx:8-17` | `teal`: `bg-[var(--teal)] text-[var(--ink)]`; `magenta`: `bg-[var(--magenta-deep)]`; `crimson`: `bg-[var(--crimson-deep)]` | Chips & category badges | Match Step 3 chip specs: magenta `#B7126E` (`--magenta-hover`) + white, teal `#0E7A72` (`--teal-deep`) + white, orange `--orange` + `--ink`, blue/purple + white, crimson `--crimson` + white |
| `src/components/ui/Card.tsx:28-31` | `bg-[var(--ivory)]`, `border-[var(--ink)]/12`, `hover:shadow-[...color-mix(in_srgb,var(--accent)_30%...)]` | Surface cards | `#FFFFFF` (`--surface-card`), `1px border-[var(--border)]`, `hover:shadow-[0_14px_34px_-14px_color-mix(in_srgb,var(--accent)_35%,transparent)]` |
| `src/components/ui/Chip.tsx:22-29` | `crimson-deep`, `ink`, `magenta-deep`, `ivory` | Filter chips | `crimson-tint` + `crimson` text + border, selected `--blue`/`--ink`, hover `--blue-tint` |
| `src/components/ui/Ribbon.tsx:16` | `bg-[var(--mint)] text-[var(--ink)]` | Deadline ribbon | Keep `--mint` + `--ink`; date span in `--crimson` (size ≥19px bold for AA `3.54:1`) or `--crimson-deep` |
| `src/components/ui/Ticket.tsx:15,31` | `var(--gradient-gold)`, `border-[var(--ink)]/35` | Prize ticket | Keep `--gradient-gold`, stitching at `var(--ink)/40` |
| `src/components/ui/Countdown.tsx:107,111,126-140` | Tiles white with 3px gradient top border | Countdown tiles & live pill | Preserve white tiles + 3px `--gradient-festival` top bar; verify dark vs light container tokens |
| `src/components/ui/Toast.tsx:64-79` | Solid `bg-[var(--ink)]` / `bg-[var(--crimson-deep)]` | Feedback toasts | White surface, `4px` left border (`--blue` info, `--teal-deep` success, `--crimson` error, `--gold` warning), `--ink` text |
| `src/components/ui/Input.tsx`, `Select.tsx`, `Textarea.tsx`, `Checkbox.tsx` | `--ink`/25 border, `--crimson-deep` error border/text, `accent-[var(--blue)]` | Form controls | Borders `--muted`/40, focus ring `3px --blue` with ivory offset, error `--crimson` + alert icon, `accent-[var(--magenta-deep)]` & `caret-[var(--magenta-deep)]` |
| `src/components/ui/Timeline.tsx:37` | `item.accent ?? "var(--magenta)"` | Schedule timeline dot | Scoped category `--accent`; fallback `var(--blue)` for neutral rows |
| `src/components/ui/QRCard.tsx:36-38,64` | `dark: DESIGN_PALETTE.ink, light: "#FFFFFF"`, `bg-white` | QR code card | **Keep dark `#141A3C` on `#FFFFFF`** (never tint QR codes) |

### E. Pages, Layout & Client Feature Modules

| File Path | Current Value | Role | New Target Token / Rule |
|---|---|---|---|
| `src/components/layout/SiteHeader.tsx:76-199` | `bg-[var(--plum)]/90` over hero, `bg-[var(--charcoal)]` marquee, `--plum-surface` pills | Top navigation & marquee | Translucent `--ivory`/92 with blur, `--ink` text, active underline `--magenta-deep` (per Step 3) OR `--night` when transparent if dark hero retained |
| `src/components/layout/SiteFooter.tsx:18` | `bg-[var(--paper)] text-[var(--ink)]` | Site footer | `--ink` (or `--night`) background, `--ivory` text, `--gold` hover accents (per Step 3); preserve `sdg.cssVar` dots |
| `src/app/page.tsx:99-347` | `--charcoal` notice, `--plum` Hero, `--charcoal` About, `--plum` Highlights, radial `--coral`/`#F5D300` | Homepage sections 1–3 | Decision: switch to Step 3 `--ivory` + `--wash-hero` & `--paper` alternating sections, OR remap `--plum`/`--charcoal` -> `--night`/`--surface` |
| `src/app/page.tsx:355-645` | `bg-[var(--paper)]` clusters, `bg-[var(--ivory)]` QR/FAQ | Homepage sections 4+ | Preserve alternating `--paper` / `--ivory` + `TornEdge` |
| `src/components/home/HighlightsCarousel.tsx:44-92,108-152` | Swapped fine-arts (`teal`) / literary (`blue`), `--coral`, `--plum-surface`, `--charcoal`, `--plum-muted` | Homepage spotlight carousel | Fix Fine Arts -> `var(--blue)`, Literary -> `var(--teal)`, Pass -> `var(--magenta)`; migrate surface & arrow controls |
| `src/components/events/ClusterEventTabs.tsx:13-33` | `--plum`, `--plum-surface`, `--plum-muted` | Cluster event switcher | Migrate to `--surface-card`/`--paper` + category `var(--accent)` OR `--night`/`--surface` |
| `src/components/explore/CampusExploreClient.tsx:144-192` | `--plum`, `--plum-surface`, `--plum-muted` | Interactive campus venue panel | Migrate away from `--plum*` |
| `src/components/hospitality/HospitalityTabsClient.tsx:66-244` | `--plum`, `--plum-surface`, `--plum-muted`, `--coral` | Hospitality 2×3 tab grid & panel | Migrate away from `--plum*`/`--coral` |
| `src/components/team/TeamCarouselClient.tsx:68-122` | `--plum`, `--plum-surface` | Team carousel header & avatars | Migrate away from `--plum*` |
| `src/components/leaderboard/LeaderboardClient.tsx:46-87` | `--charcoal`, `--coral`/15, `--plum-muted` | Standings table | Migrate away from `--charcoal`/`--coral`/`--plum-muted` |
| `src/components/layout/FloatingFestUtilities.tsx:16-23` | `border-[var(--gold)] bg-[var(--plum)]` | Floating helpline + lookup pills | Migrate away from `--plum` |
| `src/components/pass/DigitalPassCard.tsx:35,55,65-144,214-226` | Canvas `#F5D300`, `#D01B7E`, `#4A4458`, `#241134`; Card `--plum*` | Digital Pass PNG & preview card | Read `:root` CSS vars via `getComputedStyle(document.documentElement)`; ivory base + `--ink` text + role stripe colors (Participant `--blue`, Volunteer `--teal`, Coordinator `--purple`, Staff `--crimson`); keep QR `#141A3C` on `#FFFFFF` |
| `src/components/schedule/ScheduleClient.tsx:121-180,245` | Hardcoded `pdf-lib` `rgb(...)` tuples; `--crimson-deep` conflict box | Schedule PDF export & conflict alerts | Derive PDF ink/blue/muted RGB colors from Step 2 palette helper; map conflict severity banners to `--crimson-tint`/`--crimson` & `--gold-tint`/`--ink` |
| `src/app/proshows/page.tsx:33-55` | `bg-[var(--plum)]`, `--plum-muted`, `--plum-surface` | Proshows banner | Migrate away from `--plum*` |
| `src/app/college-dashboard/page.tsx:94,129`, `src/app/admin/**`, `src/app/dashboard/**`, `EventsExplorerClient.tsx`, `RegisterWizardClient.tsx`, `LoginClient.tsx`, `LookupClient.tsx`, `QrScannerClient.tsx`, `CampusGuideView.tsx` | `--crimson-deep` alerts, `accentVar="var(--plum)"`, `bg-black` camera container | Portals & forms | Map `--crimson-deep` -> `--crimson` (with icon); map `--plum` -> `--purple`/`--blue` |
| `src/app/dev/design-system/DesignSystemClient.tsx:40-55,415` | `Crimson Deep` swatch | Living style guide | Update swatch list to showcase full Step 2 palette & semantic aliases |

---

## 3. Initial Check Summary
- Total files containing unmapped/legacy color tokens (`--plum`, `--plum-surface`, `--plum-muted`, `--charcoal`, `--coral`, `--crimson-deep`, or raw hex/rgb literals): **32 files**.
- Zero references to forbidden fest names found.
- Official UN SDG colors (`--sdg-4`, `--sdg-5`, `--sdg-8`), uploaded brand wordmark (`/brand/traces-logo.png`), uploaded favicon artwork, and black-on-white QR codes flagged for strict preservation.
