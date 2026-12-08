# TRACES 2027 — Official Website

Official website for **TRACES — A National Level Cultural Fest**, presented by **Shristhi Cultural Association** at **Thiagarajar College of Engineering (TCE), Madurai** (`23 & 24 January 2027`).

## Tech Stack
- **Framework**: Next.js (App Router), React, TypeScript (`strict`)
- **Styling**: Tailwind CSS + custom CSS design tokens (`src/styles/globals.css`)
- **Motion & Icons**: Framer Motion, Lucide React
- **Validation & QR**: Zod, React Hook Form, `qrcode`
- **Testing & Quality**: Vitest, Testing Library, Playwright + `@axe-core/playwright`, ESLint, Prettier

## Local Development

```bash
cp .env.example .env.local
npm install
npm run dev
```

Open `http://localhost:3000` (and `/dev/design-system` in development for the living style guide).

## Checks

```bash
npm run check:brand
npm run typecheck
npm run lint
npm test
npm run build
npm run test:e2e
```
