# TRACES '27 — 60 / 30 / 10 Color Ratio Audit (`RATIO_AUDIT.md`)

**Branch:** `audit/ratio-and-audit-2`  
**Theme:** `TRACES LION` dark palette (`src/styles/globals.css`)  
**Rule Targets (visual pixel distribution with `img, video, canvas` hidden at `375px` and `1440px`):**
- **BASE (60%, allowed `52–70%`):** `--night` (`#0F0808`), `--night-deep` (`#0B0505`), `--surface` (`#1E0D10`), `--raised` (`#2E1216`)
- **SUPPORT (30%, allowed `20–38%`):** `--maroon` (`#7A1020`), `--cream` (`#F6E7C8`), `--sand` (`#CDB79A`), `--stone` (`#9A8670`), `--border-strong` (`#8C7358`)
- **ACCENT (10%, allowed `<= 12%`):** `--gold` (`#F5B642`), `--amber` (`#E39A2D`), `--maroon-bright` (`#B3202F`, hover/small accents), `--olive` (`#8A9A3B`), `--rose` (`#E85A6B`), `--leaf` (`#A7B85A`), `--teal` (`#4FB6B0`), `--orchid` (`#B58CE6`)

---

## 1. Baseline Pixel Distribution (Before Enforcement)

Measured via Playwright Chromium full-page screenshots on built production (`next start -p 3100`) with `img, video, canvas { visibility: hidden; opacity: 0; }`, classifying each pixel by nearest Euclidean RGB distance (`dist <= 45`) to `BASE`, `SUPPORT`, `ACCENT`, or `OTHER`:

| Route | Viewport | BASE (%) | SUPPORT (%) | ACCENT (%) | OTHER (%) | Baseline Status |
| --- | --- | ---: | ---: | ---: | ---: | --- |
| `/` | 375px | 90.36 | 2.54 | 3.49 | 3.61 | FAIL (`BASE > 70%`, `SUPPORT < 20%`) |
| `/` | 1440px | 95.06 | 1.49 | 1.79 | 1.66 | FAIL (`BASE > 70%`, `SUPPORT < 20%`) |
| `/events` | 375px | 91.75 | 2.16 | 3.93 | 2.16 | FAIL (`BASE > 70%`, `SUPPORT < 20%`) |
| `/events` | 1440px | 94.05 | 1.71 | 2.78 | 1.47 | FAIL (`BASE > 70%`, `SUPPORT < 20%`) |
| `/schedule` | 375px | 91.16 | 2.65 | 3.49 | 2.70 | FAIL (`BASE > 70%`, `SUPPORT < 20%`) |
| `/schedule` | 1440px | 95.98 | 1.34 | 1.59 | 1.09 | FAIL (`BASE > 70%`, `SUPPORT < 20%`) |
| `/register` | 375px | 90.38 | 3.07 | 3.60 | 2.95 | FAIL (`BASE > 70%`, `SUPPORT < 20%`) |
| `/register` | 1440px | 94.13 | 2.25 | 2.23 | 1.38 | FAIL (`BASE > 70%`, `SUPPORT < 20%`) |
| `/lookup` | 375px | 91.09 | 3.83 | 2.36 | 2.72 | FAIL (`BASE > 70%`, `SUPPORT < 20%`) |
| `/lookup` | 1440px | 94.34 | 2.59 | 1.75 | 1.31 | FAIL (`BASE > 70%`, `SUPPORT < 20%`) |
| `/leaderboard` | 375px | 92.12 | 2.39 | 2.71 | 2.78 | FAIL (`BASE > 70%`, `SUPPORT < 20%`) |
| `/leaderboard` | 1440px | 94.62 | 1.83 | 2.08 | 1.47 | FAIL (`BASE > 70%`, `SUPPORT < 20%`) |

**Root Cause of Baseline Failure:** Every page background, alternating section (`--bg-alt: var(--surface)`), card (`--surface-card: var(--surface)`), and footer (`var(--night-deep)`) painted `BASE` dark colors, leaving `SUPPORT` (`--maroon` + `--cream` surfaces/blocks) below `4%`.

---

## 2. DOM Audit of Large (`> 160x48px`) Accent / Maroon Surfaces & Usage Violations

Scanned every rendered DOM element across `/`, `/events`, `/schedule`, `/register`, `/lookup`, and `/leaderboard` at `375px` and `1440px` (`width > 160 && height > 48`) plus manual component grep:

| Location | Rendered Size / Trigger | Current Color / Token | Classification & Rule Check | Resolution |
| --- | --- | --- | --- | --- |
| `src/components/ui/Ribbon.tsx:16` | `/` at `375px`: `343x91`, `1440px`: `571x52` | `bg-[var(--mint)]` (`--olive #8A9A3B`, `rgb(138, 154, 59)`, `ACCENT`) | Non-button/non-ticket/non-badge banner `> 160x48` using ACCENT fill | Downgrade fill to `bg-[var(--raised)]` with `border border-[var(--amber)]/50` and `text-[var(--cream)]` / `text-[var(--gold)]` deadline highlight |
| `src/components/layout/SiteHeader.tsx:133, 228` | Persistent sticky header pill CTA + Drawer CTA | `style={{ backgroundImage: "var(--gradient-hot)" }}` | Competes with page Hero primary gold button (exceeds **at most 1 gold button per viewport** when visible over hero or footer) | Downgrade Header/Drawer CTA to `--maroon` with `--cream` text (or outlined `--cream`/`--amber`), keeping Hero `Register Now` as the sole gold CTA on `/` |
| `src/app/page.tsx:419, 522` | Multiple full ember/gold CTA buttons down Home page (`About Us`, `Clusters Explore`) | `bg-ember` / `var(--gradient-hot)` (`ACCENT`) | Multiple gold-gradient primary buttons visible simultaneously in a viewport at 1440px/768px | Downgrade secondary section buttons (`About Us` secondary action, etc.) to `--surface` / `--raised` secondary outline (`border-[var(--amber)]`) or `--maroon` / `--cream` |
| `src/components/layout/SiteFooter.tsx:72, 82` | Footer `Register Now` pill | `style={{ backgroundImage: "var(--gradient-hot)" }}` | Extra gold button inside footer viewport + sits in `SiteFooter` | Convert `SiteFooter` CTA inside maroon top band to high-contrast `--cream` button (`bg-[var(--cream)] text-[var(--ink)]`) or `--raised` |
| `src/components/layout/FloatingFestUtilities.tsx:25, 36` | Sticky mobile bottom bar `Register` pill | `var(--gradient-hot)` sticky across all mobile scroll viewports | Overlays viewport with a second gold button above every section CTA | Keep mobile bar subtle (`--maroon` with `--cream` text, or neutral `--raised`) so page primary button remains the single gold CTA per viewport |
| `src/components/hospitality/HospitalityTabsClient.tsx:66` | Active tab cells `> 160x48` | `bg-[var(--blue)]` (`--maroon-bright #B3202F`, `ACCENT`) | Large active tab button using bright accent fill (rule: *"amber only for links, icons, active tabs and dividers"*) | Downgrade active tab fill to `bg-[var(--raised)]` with `border-[var(--amber)]` and `text-[var(--gold)]` |
| `src/components/ui/Countdown.tsx:135` | Countdown tile boxes (`1440px`) | `bg-[var(--surface)]` + `3px` `--gradient-festival` top bar | Meets rule (tiles are dark `BASE` with `3px` bar and `cream`/`gold` highlight digits) | Keep; ensure digits stand out cleanly |
| `src/components/ui/Ticket.tsx:15` | Hero Prize Pool ticket (`260x66`) | `var(--gradient-gold)` | Explicitly allowed (`prize ticket`) | Keep |
| `src/app/globals.css:385` | `h1` & section `h2.text-display-gradient` (`628x56`, `798x56`, `1024x56`) | `background-clip: text` linear gradient | Foreground text fill only (`color: transparent` clipped to glyphs); background behind text is `transparent` (`BASE`/`SUPPORT`) | Exclude transparent-box `background-clip: text` headings in DOM background audit; keep solid/clipped text AA |

---

## 3. Rebalancing Strategy to Enforce `60 / 30 / 10` Across All Routes

1. **Group raw tokens in `src/styles/globals.css`** under explicit `BASE (60%)`, `SUPPORT (30%)`, and `ACCENT (10%)` comment headers without renaming any CSS variable.
2. **Global Footer Top Band (`--maroon #7A1020`, `cream on maroon = 8.9:1`):** Convert `SiteFooter`'s top band (logo, links, contact column, coordinator marquee strip container stays `--surface` inside dark footer bottom bar) to `bg-[var(--maroon)] text-[var(--cream)]`. This establishes **one maroon band per page** on `/`, `/events`, `/schedule`, `/register`, `/lookup`, and `/leaderboard`.
3. **Warm Editorial Cream Surfaces (`--cream #F6E7C8`, `SUPPORT`) for Balanced `20–38%` Support:**
   - Because `/events` and `/schedule` and `/` are much taller than the footer alone, use `.cream-surface` (`bg-[var(--cream)] text-[var(--ink)]`, contrast `16.2:1` / `14.7:1`) on:
     - `/` alternating band (`About Us` + `Highlights` / `UN SDGs` / `Participating Colleges` — calibrated after measurement so `/` hits ~`58–66% BASE`, `24–33% SUPPORT`, `< 8% ACCENT`),
     - `/events` Explorer / Cultural Clusters alternating panel or Event cards `.cream-surface` (`bg-[var(--cream)] text-[var(--ink)]`),
     - `/schedule` timeline day cards (`Card` inside `.cream-surface` band or editorial paper cards),
     - `/register`, `/lookup`, `/leaderboard` main container/cards tuned with `.cream-surface` or `--maroon` footer top band sizing so both `375px` and `1440px` hit `BASE 52–70%`, `SUPPORT 20–38%`, `ACCENT <= 12%`.
4. **Automated CI Regression Gate (`tests/e2e/color-ratio.spec.ts`):** Measure pixel buckets on `/`, `/events`, `/schedule`, `/register`, `/lookup`, `/leaderboard` at `375px` and `1440px` and assert `52 <= BASE <= 70`, `20 <= SUPPORT <= 38`, `ACCENT <= 12` while printing exact percentages per route.

---

## 4. Verified Post-Enforcement Pixel Distribution (`tests/e2e/color-ratio.spec.ts`)

| Route | Viewport | BASE (%) | SUPPORT (%) | ACCENT (%) | OTHER (%) | Result |
| --- | --- | ---: | ---: | ---: | ---: | --- |
| `/` | 375px | 58.91 | 34.35 | 2.76 | 3.97 | **PASS** |
| `/` | 1440px | 62.78 | 34.22 | 1.35 | 1.65 | **PASS** |
| `/events` | 375px | 69.73 | 24.32 | 3.76 | 2.19 | **PASS** |
| `/events` | 1440px | 67.87 | 28.25 | 2.51 | 1.36 | **PASS** |
| `/schedule` | 375px | 61.97 | 32.03 | 3.21 | 2.80 | **PASS** |
| `/schedule` | 1440px | 69.81 | 27.84 | 1.35 | 1.00 | **PASS** |
| `/register` | 375px | 56.49 | 37.03 | 3.40 | 3.08 | **PASS** |
| `/register` | 1440px | 68.02 | 28.71 | 2.02 | 1.26 | **PASS** |
| `/lookup` | 375px | 57.93 | 36.97 | 2.18 | 2.91 | **PASS** |
| `/lookup` | 1440px | 68.23 | 29.05 | 1.54 | 1.18 | **PASS** |
| `/leaderboard` | 375px | 60.60 | 33.54 | 2.98 | 2.87 | **PASS** |
| `/leaderboard` | 1440px | 69.36 | 27.44 | 1.86 | 1.34 | **PASS** |

- `contrast.test.ts`: **37/37 passed** (`cream on night = 16.2`, `gold on night = 11.0`, `cream on maroon = 8.9`).
