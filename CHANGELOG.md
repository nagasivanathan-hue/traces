# Changelog

## [0.1.0] - 2026-12-08 (Phase 0 — Foundation)
### Added
- Next.js App Router + TypeScript strict + Tailwind CSS v4 + Framer Motion + Zod + QRCode scaffold with pinned dependencies.
- Design tokens, fluid typography (`Bricolage Grotesque`, `Plus Jakarta Sans`, `Kaushan Script`, `JetBrains Mono`, `Noto Sans Tamil`), and WCAG AA contrast utilities (`src/styles/globals.css`, `src/lib/contrast.ts`).
- Central fest configuration (`src/config/site.ts`), Zod env validation (`src/lib/env.ts`), feature flags (`src/lib/flags.ts`), and clearly marked `/public/brand/` placeholder SVGs.
- Signature graphics (`TracesWordmark`, `HandPrint`, `FolkBorder`, `BrushStroke`, `PaintBlob`, `TornEdge`).
- Full UI primitive library (`Button`, `Chip`, `Badge`, `Card`, `Tabs`, `Accordion`, `Dialog`, `Drawer`, `Toast`, `Input`, `Select`, `Checkbox`, `Textarea`, `Skeleton`, `EmptyState`, `Ribbon`, `Ticket`, `Countdown`, `Timeline`, `QRCard`, `Stat`, `Marquee`).
- Living style guide at `/dev/design-system` (dev/flag-gated), themed `404`, error, loading, `robots.ts`, `sitemap.ts`, and CSP middleware.
- Unit tests (Vitest), Playwright + `@axe-core/playwright` e2e tests, brand/contact hygiene script, GitHub Actions CI, `OWNER_TODO.md`, and `docs/DECISIONS.md`.
