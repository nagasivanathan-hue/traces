# TRACES '27 — P6 Color Inventory & Role Mapping Audit (`TRACES NIGHT`)

> **Branch**: `feat/p6-traces-night`  
> **Scope**: Transition from Light Ivory Editorial (`theme/traces-palette`) to the **TRACES NIGHT** dark design system (`#0A0B1E`) while preserving immutable institutional marks, official UN SDG tiles, photography, QR code contrast patches, and `@media print` ivory stylesheets.

---

## 1. Raw Token Transition Inventory

| Role | Old Light Value | New TRACES NIGHT Token & Value |
|---|---|---|
| Primary Page Background (`--bg`) | `--ivory: #FBF9F4` | `--night: #0A0B1E` |
| Alternating Section Surface (`--bg-alt`) | `--paper: #F3EFE6` | `--night-deep: #06071A` |
| Card / Elevated Container (`--surface-card`) | `--white: #FFFFFF` | `--surface: #14163A` |
| Elevated Input / Control (`--surface-raised`) | `--ivory / #FFFFFF` | `--raised: #1D2050` |
| Soft Hairline Border (`--border-subtle`) | `rgb(20 26 60 / 0.12)` | `--border-soft: rgba(251, 249, 244, 0.10)` |
| Input / Control Border (`--border-strong`) | `rgb(91 96 122 / 0.40)` | `--border-strong: #6B71A6` (>= 3:1 UI boundary) |
| Primary Heading / High-Contrast Ink (`--text`) | `--ink: #141A3C` | `--ivory: #FBF9F4` (18.5:1 on `--night`) |
| Body Copy (`--text-body`, 17–18px) | `--ink / --muted` | `--soft: #C4C7E3` (11.7:1 on `--night`, 10.5:1 on `--surface`) |
| Captions & Labels (`--text-muted`) | `--muted: #5B607A` | `--dim: #8E93BA` (6.5:1 on `--night`, 5.8:1 on `--surface`) |
| Links (`--link` / `--link-hover`) | `--blue` / `--blue-hover` | `--aqua: #22D9C9` (11.0:1) -> hover `--gold: #FFC62E` (12.4:1) |
| Primary CTA Button | `--magenta-deep` / white | `--gradient-hot` (`135deg #FF2D9B -> #FF8A1F -> #FFC62E`) with `--night` text; solid `--blue` uses `#FFFFFF` |
| Secondary CTA Button | `1.5px --blue` border | `1.5px rgb(251 249 244 / 0.60)` border with `--ivory` text |
| Focus Ring (`--focus-ring`) | `3px --blue` | `3px --gold` (`#FFC62E`) with `--night` offset |
| Error / Validation (`--danger`) | `--crimson: #D7263D` | `--red: #FF4057` (`5.7:1` on `--night` & `--surface`) |
| Success (`--success`) | `--teal-deep: #0E7A72` | `--aqua: #22D9C9` (`11.0:1` on `--night`) |
| Navbar Chrome | Ivory `92%` + blur | `--night` at `80%` alpha + blur |
| Footer Surface | `--ink: #141A3C` | `--night-deep: #06071A` |

## 2. Small-Text Safe Category Text Tokens
Because raw `#4D63FF` (`--blue`) and `#9158FF` (`--violet`) are large-text/graphic only on dark surfaces, P6 uses dedicated small-text variants wherever category accents appear as body labels, tags, or badges:
- **Music & Dance**: graphic/border `--magenta` (`#FF2D9B`), small text `--magenta-text` (`#FF6FB8`, `7.6:1` on `--night`)
- **Theatre & Stage**: graphic/text `--orange` (`#FF8A1F`, small-text safe on `--night` & `--surface`)
- **Fine Arts**: graphic/border `--blue` (`#4D63FF`), small text `--blue-text` (`#8C9BFF`, `7.6:1` on `--night`)
- **Literary**: graphic/text `--aqua` (`#22D9C9`, `11.0:1` on `--night`)
- **Other Competitions**: graphic/border `--violet` (`#9158FF`), small text `--violet-text` (`#B79CFF`, `8.5:1` on `--night`)

## 3. Immutable Elements (Explicitly Exempt from Recoloring)
- Official Institutional Logos (`TCE`, `Shristhi`, accreditation badges) sit on an explicit `--ivory` logo shelf / pill strip (`bg-[var(--ivory)] text-[var(--night)]`).
- Official UN SDG badge hues (`#C5192D`, `#FF3A21`, `#A21942`) preserved unchanged.
- All QR codes (`QRCard.tsx`, `DigitalPassCard.tsx`, homepage QR passes) render dark `#141A3C` modules on a crisp `#FFFFFF` patch.
- `@media print` and printable ID card export sheets invert back to `--ivory` (`#FBF9F4`) background with `#141A3C` ink and strip shadows/glows.

## 4. Audited File Inventory
- Core CSS & Contrast Math: `src/styles/globals.css`, `src/lib/contrast.ts`, `src/lib/__tests__/contrast.test.ts`
- Document Shell, Metadata, Icons & Error Boundaries: `src/app/layout.tsx`, `public/manifest.webmanifest`, `src/lib/ogImage.tsx`, `src/app/not-found.tsx`, `src/app/error.tsx`, `src/app/global-error.tsx`, `src/components/layout/MaintenanceScreen.tsx`
- Chrome, Navigation & Utilities: `src/components/layout/SiteHeader.tsx`, `src/components/layout/SiteFooter.tsx`, `src/components/layout/FloatingFestUtilities.tsx`
- SVG Graphics: `src/components/graphics/{BrushStroke,FolkBorder,HandPrint,PaintBlob,TornEdge,TracesWordmark}.tsx`
- Primitives: `src/components/ui/{Accordion,Badge,Button,Card,Checkbox,Chip,Countdown,Dialog,Drawer,EmptyState,HandprintLoader,Input,QRCard,Ribbon,Select,Stat,Tabs,Textarea,Ticket,Timeline,Toast}.tsx`
- Feature Pages & Client Components: `src/app/**/page.tsx`, `src/components/{admin,auth,college,contact,dashboard,events,explore,gallery,home,hospitality,leaderboard,lookup,pass,pricing,register,schedule,team}/*.tsx`
- Lazy Dynamic Intro: `src/components/home/CinematicIntroOverlay.tsx` + `src/components/home/CinematicIntroGate.tsx`
