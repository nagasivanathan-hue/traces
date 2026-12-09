# TRACES 2027 — Color Theme Reference (`theme/traces-palette`)

All colors live in [src/styles/globals.css](file:///c:/Users/ELCOT/Downloads/traces%20web/src/styles/globals.css) (`:root` + `@theme inline`) and are mirrored in [src/lib/contrast.ts](file:///c:/Users/ELCOT/Downloads/traces%20web/src/lib/contrast.ts) for automated WCAG 2.1 AA testing, Open Graph rendering, and PDF/QR export utilities.

> **Never hardcode hex/rgb/hsl/oklch literals** inside components or routes (exceptions: UN SDG official tiles, official logo files, high-contrast dark-on-white QR codes, and the CSS-failure `global-error.tsx` fallback which reads from `DESIGN_PALETTE`).

---

## 1. Raw Palette & Semantic Aliases

| Token | Value | Primary Role |
|---|---|---|
| `--ivory` / `--bg` | `#FBF9F4` | Default page canvas, Hero backdrop (`+ --wash-hero`), HTML/body pre-paint |
| `--paper` / `--bg-alt` | `#F3EFE6` | Alternating sections (`TornEdge` dividers), tablist track, secondary panels |
| `--white` / `--surface-card` | `#FFFFFF` | Elevated cards, countdown tiles, toast surface, form inputs |
| `--ink` / `--text` | `#141A3C` | Primary body & heading text (`16.1:1` on ivory), dark footer ground |
| `--muted` / `--text-muted` | `#5B607A` | Secondary text, helper copy, metadata (`5.9:1` on ivory) |
| `--blue` / `--link` / `--focus-ring` | `#1D2DBA` | Links, neutral accents, secondary button outlines, default 3px focus ring (`9.3:1` on ivory) |
| `--blue-hover` / `--blue-press` / `--blue-tint` | `#172495` / `#111B70` / `#E8EAF8` | Link hover/visited, secondary button hover wash |
| `--magenta-deep` | `#C0126F` | Primary CTA fill (`5.9:1` with white), small editorial accents (`5.6:1` on ivory), `caret-color` / `accent-color` |
| `--magenta` / `--magenta-hover` / `--magenta-press` / `--magenta-tint` | `#E5178A` / `#B7126E` / `#890E53` / `#FCE8F3` | Music & Dance cluster (`--accent`), chip fills (`#B7126E` = `6.3:1`), primary hover/press |
| `--gold` / `--gold-light` / `--gold-tint` | `#F4B81E` / `#FFD866` / `#FEF8E8` | Tagline brush stroke, Prize Ticket (`--gradient-gold`), `::selection` highlight (`--gold-light`), dark-surface focus ring |
| `--orange` / `--orange-tint` | `#F7941D` / `#FEF4E8` | Theatre & Stage cluster (`--accent`), fills/icons with `--ink` text (`7.4:1`) |
| `--teal` / `--teal-deep` / `--teal-tint` | `#12998E` / `#0E7A72` / `#E7F5F4` | Literary cluster (`--accent`), success states/badges (`--teal-deep` + white = `5.2:1`) |
| `--purple` / `--purple-hover` / `--purple-tint` | `#6A2BC8` / `#5522A0` / `#F0EAFA` | Other Competitions cluster (`--accent`), `7.2:1` on ivory |
| `--crimson` / `--crimson-tint` | `#D7263D` / `#FBE9EC` | Form field errors (`4.7:1` on ivory + icon), alert borders/icons (`--ink` text on `--crimson-tint`) |
| `--mint` | `#A9E5E1` | Deadline Ribbon backdrop (`--ink` text `12.1:1`; `--crimson` bold `>=19px` date `3.54:1`) |
| `--night` / `--surface` | `#0E1030` / `#181B45` | Night surfaces & footer/pill card contrast layer |

---

## 2. Category `--accent` Map

Each competition cluster route sets `style={{ "--accent": category.cssVar }}` via `siteConfig.categories`:
- **Music & Dance**: `--magenta` (`#E5178A`) — paired with Music icon
- **Theatre & Stage**: `--orange` (`#F7941D`) — paired with Drama icon (`--ink` icon contrast inside `PaintBlob`)
- **Fine Arts**: `--blue` (`#1D2DBA`) — paired with Palette icon
- **Literary**: `--teal` (`#12998E`) — paired with BookOpen icon
- **Other Competitions**: `--purple` (`#6A2BC8`) — paired with Star icon

---

## 3. Do & Don't Rules

- **DO** alternate page sections between `--ivory` and `--paper` with `TornEdge` dividers; place cards on `--surface-card` (`#FFFFFF`) with `1px border-[var(--border-subtle)]`.
- **DO** read `:root` CSS variables via `getComputedStyle(document.documentElement)` inside `<canvas>` drawing utilities (`DigitalPassCard.tsx`).
- **DO** pair every color state (category badges, schedule conflict banners, form validation errors, toast alerts) with explicit text labels and/or Lucide icons so color is never the sole signal.
- **DO NOT** use `--orange` or `--gold` directly as text color on `--ivory` or `--paper` (`2.2:1` and `1.7:1` contrast — fails WCAG AA). Use `--ink` text on `--orange`/`--gold` fills instead.
- **DO NOT** place small (`<19px`) `--crimson` body text inside `--crimson-tint` (`4.24:1`) or `--mint` (`3.54:1`); use `--ink` body text inside `--crimson-tint` containers and keep `Ribbon` date typography at `>=19px bold`.
- **DO NOT** tint QR codes or alter UN SDG official colors (`--sdg-4`, `--sdg-5`, `--sdg-8`).

---

## 4. How to Add or Adjust a Color

1. Add the hex token (and `--rgb-<name>` if opacity utilities like `bg-<token>/20` are needed) in `:root` and `@theme inline` inside [src/styles/globals.css](file:///c:/Users/ELCOT/Downloads/traces%20web/src/styles/globals.css).
2. Mirror the key in `DESIGN_PALETTE` inside [src/lib/contrast.ts](file:///c:/Users/ELCOT/Downloads/traces%20web/src/lib/contrast.ts).
3. Add foreground/background AA assertions (`>= 4.5:1` small text or `>= 3.0:1` large/graphics) in [src/lib/__tests__/contrast.test.ts](file:///c:/Users/ELCOT/Downloads/traces%20web/src/lib/__tests__/contrast.test.ts).
4. Run `npm test`, `npm run check:brand`, `npm run build`, and `playwright test` (`axe-core`) to verify.
