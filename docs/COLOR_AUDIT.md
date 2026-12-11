# TRACES '27 — Comprehensive Color & Token Audit (`COLOR_AUDIT.md`)

> **Audit Scope:** Full-codebase migration from legacy `"TRACES NIGHT"` (`#0A0B1E` / `#FF2D9B` / `#4D63FF`) to canonical **`"TRACES LION"`** (`#0F0808` / `#7A1020` / `#E39A2D` / `#F5B642` / `#F6E7C8`).  
> **Single Source of Truth:** CSS custom properties in [src/styles/globals.css](file:///c:/Users/ELCOT/Downloads/traces%20web/src/styles/globals.css) + Tailwind v4 `@theme inline` tokens (with RGB channel vars for alpha modifiers) and JS constants in [src/lib/contrast.ts](file:///c:/Users/ELCOT/Downloads/traces%20web/src/lib/contrast.ts). Zero arbitrary component hex literals elsewhere.

---

## 1. Master Color Mapping by Role

| Role | Legacy `"TRACES NIGHT"` Value | New `"TRACES LION"` Token | Hex / RGBA | Contrast / Rule |
|---|---|---|---|---|
| **Page Backdrop (`--night`)** | `#0A0B1E` | `--night` (`bg-night`) | `#0F0808` | Base page background, critical CSS, `theme-color`, manifest, OG canvas |
| **Card / Section Surface (`--surface`)** | `#14163A` | `--surface` (`bg-surface`) | `#1E0D10` | Cards, alternating section wash, navbar surface (`bg-surface/95`) |
| **Raised Surface / Inputs (`--raised`)** | `#1D2050` | `--raised` (`bg-raised`) | `#2E1216` | Input fields, active nav pills, elevated popovers |
| **Primary Headings (`--cream`)** | `#FBF9F4` | `--cream` (`text-cream`) | `#F6E7C8` | `16.2 / 15.3 / 14.2:1` on `night / surface / raised` |
| **Body Copy (`--sand`)** | `#C4C7E3` | `--sand` (`text-sand`) | `#CDB79A` | `10.2 / 9.7 / 8.9:1` on `night / surface / raised` (`17–18px`, `lh 1.65–1.7`) |
| **Muted / Captions (`--stone`)** | `#8E93BA` | `--stone` (`text-stone`) | `#9A8670` | `5.7 / 5.4 / 5.0:1` on `night / surface / raised` |
| **Primary Brand Fill (`--maroon`)** | — | `--maroon` (`bg-maroon`) | `#7A1020` | `8.9:1` with `--cream` text. **Never used as text on dark.** |
| **Hover / Alternate Brand Fill (`--maroon-bright`)** | `#FF2D9B` | `--maroon-bright` | `#B3202F` | `5.4:1` with `--cream` text. **Never used as text on dark.** |
| **Links / Amber Accent (`--amber`)** | `#FF8A1F` | `--amber` (`text-amber`) | `#E39A2D` | `8.4 / 8.0 / 7.4:1` on dark; `8.4:1` with `--night` fill text |
| **Primary Focus / Highlights (`--gold`)** | `#FFC62E` | `--gold` (`text-gold`) | `#F5B642` | `11.0 / 10.4 / 9.6:1` on dark; `11.0:1` with `--night` fill text; `3px` focus ring |
| **Success (`--olive`)** | `#22D9C9` | `--olive` (`text-olive`) | `#8A9A3B` | `6.4 / 6.0 / 5.6:1` on dark (`4.5:1+` WCAG AA); pair with icon/label |
| **Soft Hairline Border (`--border-soft`)** | `rgba(251,249,244,0.10)` | `--border-soft` | `rgba(246, 231, 200, 0.10)` | Card borders, section table hairlines |
| **Strong / Input Border (`--border-strong`)** | `#6B71A6` | `--border-strong` | `#8C7358` | `4.2:1` on `--surface` (`>= 3.0:1` UI boundary) |
| **Category 1 — Music & Dance (`--rose`)** | `#FF2D9B` | `--rose` | `#E85A6B` | `5.8 / 5.5 / 5.0:1` on dark (`>= 4.5:1`) & errors (`role="alert"`) |
| **Category 2 — Theatre & Stage (`--amber`)** | `#FF8A1F` | `--amber` | `#E39A2D` | `8.4 / 8.0 / 7.4:1` on dark |
| **Category 3 — Fine Arts (`--leaf`)** | `#4D63FF` | `--leaf` | `#A7B85A` | `8.9 / 8.4 / 7.7:1` (`>= 7:1` on `--night`) |
| **Category 4 — Literary (`--teal`)** | `#22D9C9` | `--teal` | `#4FB6B0` | `8.6 / 8.1 / 7.5:1` (`>= 7:1` on `--night`) |
| **Category 5 — Other (`--orchid`)** | `#9158FF` | `--orchid` | `#B58CE6` | `7.3 / 6.9 / 6.3:1` (`>= 7:1` on `--night`) |
| **Ember Gradient (`--gradient-ember`)** | `135deg #FF2D9B→#FF8A1F→#FFC62E` | `--gradient-ember` | `linear-gradient(135deg, #B3202F, #E39A2D 55%, #F5B642)` | Primary CTAs, section thin dividers |
| **Temple Atmospheric Wash (`--gradient-temple`)** | Neon aurora blue/magenta radial | `--gradient-temple` | `radial-gradient(circle at 50% 22%, rgba(227,154,45,0.28), transparent 60%), linear-gradient(180deg, #0F0808, #1E0D10)` | Hero & ruined-temple intro backdrop |
| **Warm Ambient Glow (`--glow-ember`)** | `0 12px 40px -8px rgba(255,45,155,0.55)` | `--glow-ember` | `0 12px 40px -8px rgba(227, 154, 45, 0.45)` | Static warm glow (no heavy animated blur) |

---

## 2. File-by-File Inventory Audited & Remapped

1. **CSS Tokens & Tailwind (`src/styles/globals.css`)**:
   - `:root` palette, RGB channels (`--rgb-night`, `--rgb-surface`, `--rgb-raised`, `--rgb-cream`, `--rgb-sand`, `--rgb-stone`, `--rgb-maroon`, `--rgb-maroon-bright`, `--rgb-amber`, `--rgb-gold`, `--rgb-olive`, `--rgb-rose`, `--rgb-leaf`, `--rgb-teal`, `--rgb-orchid`, `--rgb-border-strong`), `@theme inline` exposure supporting `/alpha` modifiers (`bg-night/80`, `border-cream/60`), subtle temple-stone/kolam CSS pattern (`opacity: 0.06`), `5%` SVG grain, card accent top borders, `:focus-visible` (`3px solid var(--gold)`, offset `--night`), `.cream-surface` (logo shelves), and `@media print` flip (`#F6E7C8` / `#1A0D0E`).
2. **Contrast Registry (`src/lib/contrast.ts`, `src/lib/__tests__/contrast.test.ts`)**:
   - Export `LION_PALETTE` alongside `DESIGN_PALETTE` (retaining `NIGHT_PALETTE` alias if referenced externally, mapped to `#0F0808` TRACES LION values) and verify every WCAG AA/UI contrast rule in Vitest (including forbidding `--maroon` / `--maroon-bright` as text on dark and `--cream` / `#FFFFFF` on `--gold` / `--amber` fills).
3. **HTML Shell, Meta, Manifest, Favicons & OG (`src/app/layout.tsx`, `public/manifest.webmanifest`, `public/favicon.svg`, `src/lib/ogImage.tsx`, `src/app/not-found.tsx`, `src/app/error.tsx`, `src/app/global-error.tsx`)**:
   - `viewport.themeColor`, `colorScheme: "dark"`, inline critical `<style>` background/foreground (`#0F0808` / `#F6E7C8`).
   - `public/manifest.webmanifest` `background_color` & `theme_color` = `#0F0808`.
   - `next/og` (`1200x630`): `#0F0808` canvas background, `#F6E7C8` display typography, ember bar gradient `#B3202F -> #E39A2D -> #F5B642`, TRACES mark & category hex accents from `LION_PALETTE`.
4. **Hardcoded Hex Cleanups across UI Components & Pages**:
   - Replace inline `bg-[linear-gradient(135deg,#FF2D9B,#FF8A1F,#FFC62E)]` in `Button.tsx`, `Countdown.tsx`, `HighlightsCarousel.tsx`, `HospitalityTabsClient.tsx`, `AdminP3OperationsPanel.tsx`, `QrScannerClient.tsx`, `RegisterWizardClient.tsx`, `proshows/page.tsx`, and `SiteHeader.tsx` / `SiteFooter.tsx` / `FloatingFestUtilities.tsx` with `--gradient-ember` / `bg-gold text-night` utility classes (zero component hexes).
   - Update `QRCard.tsx` (`text-[#1D2DBA]` -> `--maroon` / dark ink on white patch), `page.tsx` (`text-[#5B607A]` -> `#4A3336` warm ink on cream logo shelf), `RegisterWizardClient.tsx` (`theme: { color: "#B3202F" }`), and `CinematicIntroOverlay.tsx` (warm amber/gold/maroon ember palette `<= 20` particles).
5. **Immutable L9 Exemptions Preserved**:
   - Official Institutional Logos (`tce-logo.svg`, `shristhi-logo.svg`, accreditation badges) sit inside clean `.cream-surface` / `#F6E7C8` logo shelves without recoloring.
   - UN SDGs 4, 5, 8 preserve `#C5192D`, `#FF3A21`, `#A21942`.
   - Verification QR codes preserve dark ink (`#1A0D0E`) on solid `#FFFFFF` patches (`border-strong`).
   - Print exports (`src/lib/admin/exports.ts` & `@media print`) keep clean high-contrast print output (`#F6E7C8` / `#FFFFFF` + dark ink).
