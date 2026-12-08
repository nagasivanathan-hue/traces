# Architecture & Product Decisions (`DECISIONS.md`)

## 2026-12-08 — Phase 0: Foundation
1. **Tailwind CSS v4 `@theme inline` + CSS Custom Properties**: All design tokens are defined as CSS variables in `src/styles/globals.css` and mapped via `@theme inline` so components never hardcode hex values and category pages can scope `--accent` seamlessly.
2. **Accessible Contrast Adjustment (`--crimson-deep`, `--magenta-deep`)**: Automated WCAG 2.1 AA audit (`src/lib/__tests__/contrast.test.ts`) verifies all foreground/background pairs. Added `--crimson-deep: #9E1428` alongside `--crimson: #D7263D` so small text on `--ivory` and `--mint` ribbons exceeds 4.5:1 while preserving `--crimson` for large display accents.
3. **Single Source of Truth (`src/config/site.ts`)**: All fest metadata, dates (IST), categories, SDGs, unverified accreditations, and contact surfaces live strictly in `src/config/site.ts`, enforced via `scripts/check-hygiene.mjs`.
4. **Style Guide Route Gating**: `/dev/design-system` is gated by `getFeatureFlags().designSystem` (disabled in `production` unless `NEXT_PUBLIC_ENABLE_DESIGN_SYSTEM=true`) and excluded from `sitemap.ts` and `robots.ts`.
5. **Security Headers & CSP (`src/proxy.ts`)**: Configured `next.config.ts` security headers and Next.js 16 `src/proxy.ts` per-request nonce-based Content Security Policy.
6. **Pinned Dependencies & Build Backend**: All dependencies in `package.json` are pinned to exact versions (`npm audit` = 0 vulnerabilities). `next build --webpack` is used so `next/font/google` self-hosting runs cleanly through Node networking on Windows and CI.
