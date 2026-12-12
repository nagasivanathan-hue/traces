# TRACES 2027 — Color & Mascot Theme Reference (`TRACES LION`)

All color, gradient, glow, and texture tokens live in [src/styles/globals.css](file:///c:/Users/ELCOT/Downloads/traces%20web/src/styles/globals.css) (`:root` + `@theme inline`) and are mirrored in `LION_PALETTE` inside [src/lib/contrast.ts](file:///c:/Users/ELCOT/Downloads/traces%20web/src/lib/contrast.ts) for automated WCAG 2.1 AA testing, `next/og` social cards, and QR/PDF utilities. Full token mapping is documented in [docs/COLOR_AUDIT.md](file:///c:/Users/ELCOT/Downloads/traces%20web/docs/COLOR_AUDIT.md).

> **Never hardcode hex/rgb/hsl/oklch literals** inside components or routes (exemptions: UN SDG official tiles, official institutional logos, dark-on-white QR code patches, and `global-error.tsx` fallback which reads from `NIGHT_PALETTE`).

---

## 1. TRACES LION Core Tokens & Roles

| Token | Value | Primary Role & Contrast |
|---|---|---|
| `--night` / `--bg` | `#0F0808` | Primary warm obsidian canvas, hero background, HTML/body pre-paint, sticky nav (`rgba(15,8,8,0.80)` + blur) |
| `--surface` / `--surface-card` | `#1E0D10` | Alternating page sections, elevated cards, countdown digit tiles |
| `--raised` | `#2E1216` | Inputs, inactive chips/buttons, subtle inner containers |
| `--maroon` | `#7A1020` | Emblem/banner fills with `--cream` text (`8.9:1`), never dark prose |
| `--maroon-bright` | `#B3202F` | Alternate CTA buttons & ember gradient start with `--cream` text (`5.4:1`) |
| `--amber` | `#E39A2D` | Links (`8.4:1` on night), primary filled accents (always paired with `--night` text `8.4:1`), Theatre & Stage accent |
| `--gold` | `#F5B642` | Focus rings (`3px --gold`), Prize Pool ticket, countdown/nav underlines, solid gold CTA buttons (`--night` text `11.0:1`), link hover |
| `--cream` / `--text` | `#F6E7C8` | Display headings (`16.2:1` on night), secondary outline buttons (`60%` alpha), **Cream Logo Shelf** surfaces |
| `--sand` / `--text-body` | `#CDB79A` | Body copy (`10.2:1` on night, 17–18px, `line-height 1.65`, `max-width 68ch`) |
| `--stone` / `--text-muted` | `#9A8670` | Captions, metadata, timestamps (`5.7:1` on night) |
| `--border-strong` / `--border-soft` | `#8C7358` / `rgba(246,231,200,0.10)` | Input borders (`4.2:1` on surface) and subtle card/divider borders |
| `--olive` | `#8A9A3B` | Success states (`6.4:1` on night + icon/label) |
| `--rose` | `#E85A6B` | Music & Dance cluster, validation errors (`5.8:1` on night + `AlertCircle` icon) |
| `--leaf` | `#A7B85A` | Fine Arts cluster |
| `--teal` | `#4FB6B0` | Literary Competitions cluster |
| `--orchid` | `#B58CE6` | Other Competitions cluster |
| `--gradient-ember` | `linear-gradient(135deg,#B3202F 0%,#E39A2D 55%,#F5B642 100%)` | Primary CTA buttons (`--night` dark text) and section ember dividers |
| `--gradient-temple` | `radial-gradient(circle at 50% 24%,rgba(227,154,45,0.28),transparent 58%),linear-gradient(180deg,#0F0808 0%,#1E0D10 100%)` | Hero temple wash and ruined-temple intro lighting |
| `--glow-ember` | `0 12px 40px -8px rgba(227,154,45,0.45)` | Static warm ember button/spotlight shadow |

---

## 2. Mascot & Signature Interactions
- **Mascot registry:** [src/config/mascot.ts](file:///c:/Users/ELCOT/Downloads/traces%20web/src/config/mascot.ts) & [src/components/graphics/Mascot.tsx](file:///c:/Users/ELCOT/Downloads/traces%20web/src/components/graphics/Mascot.tsx). Renders transparent owner WebP/SVG cutouts once supplied under `/public/mascot/`, and warm TRACES LION emblem placeholders until then (tracked in [OWNER_TODO.md](file:///c:/Users/ELCOT/Downloads/traces%20web/OWNER_TODO.md)).
- **"Leave your trace" Amber Paw Prints:** [src/components/home/PawTraceField.tsx](file:///c:/Users/ELCOT/Downloads/traces%20web/src/components/home/PawTraceField.tsx) & [src/components/graphics/PawPrint.tsx](file:///c:/Users/ELCOT/Downloads/traces%20web/src/components/graphics/PawPrint.tsx) (`<= 40` cursor trail particles + `<= 12` hero click-stamps, fine pointers only, suppressed under `prefers-reduced-motion`).
- **Ruined-Temple Cinematic Intro:** [src/components/home/CinematicIntroOverlay.tsx](file:///c:/Users/ELCOT/Downloads/traces%20web/src/components/home/CinematicIntroOverlay.tsx) (`<= 20` floating embers, `05 -> 01` over 5s, `0.6s` exit, Esc/Enter/Skip, off under reduced-motion/Save-Data/slow connections, sound off by default).

---

## 3. Do & Don't Rules
- **DO NOT** use `--maroon` or `--maroon-bright` as small text on `--night` or `--surface`.
- **DO NOT** place `--cream` or white text on `--gold` or `--amber` fills — always pair with `--night` (`#0F0808`).
- **DO NOT** tint official TRACES / TCE / Shristhi logos, accreditation badges, UN SDG tiles, QR patches, or mascot cutouts (`L9`).
- **DO** rely on `@media print` in [src/styles/globals.css](file:///c:/Users/ELCOT/Downloads/traces%20web/src/styles/globals.css), which flips pages to `#F6E7C8` cream paper with `#1A0D0E` dark ink.
