export interface RGB {
  r: number;
  g: number;
  b: number;
}

export function parseHex(hex: string): RGB {
  const clean = hex.replace(/^#/, "").trim();
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) {
    throw new Error(`Invalid 6-digit hex colour: ${hex}`);
  }
  return {
    r: Number.parseInt(clean.slice(0, 2), 16),
    g: Number.parseInt(clean.slice(2, 4), 16),
    b: Number.parseInt(clean.slice(4, 6), 16),
  };
}

function linearizeChannel(channel255: number): number {
  const c = channel255 / 255;
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

export function relativeLuminance(hex: string): number {
  const { r, g, b } = parseHex(hex);
  return (
    0.2126 * linearizeChannel(r) +
    0.7152 * linearizeChannel(g) +
    0.0722 * linearizeChannel(b)
  );
}

export function contrastRatio(foregroundHex: string, backgroundHex: string): number {
  const l1 = relativeLuminance(foregroundHex);
  const l2 = relativeLuminance(backgroundHex);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

/**
 * Light/Print/QR immutable palette (used for @media print, printable PDF cards, and QR white patches).
 */
export const DESIGN_PALETTE = {
  white: "#FFFFFF",
  cream: "#F6E7C8",
  ivory: "#F6E7C8",
  paper: "#EFE0BE",
  ink: "#1A0D0E",
  muted: "#5E493C",
  maroon: "#7A1020",
  maroonBright: "#B3202F",
  amber: "#E39A2D",
  gold: "#F5B642",
  olive: "#8A9A3B",
  rose: "#E85A6B",
  leaf: "#A7B85A",
  teal: "#4FB6B0",
  orchid: "#B58CE6",
  night: "#0F0808",
  surface: "#1E0D10",
  // Legacy export aliases mapped cleanly to TRACES LION equivalents
  blue: "#7A1020",
  magenta: "#B3202F",
  magentaDeep: "#7A1020",
} as const;

/**
 * Canonical "TRACES LION" dark theme palette (Single Source of Truth for runtime metadata, OG cards, CSS tokens & WCAG tests).
 */
export const LION_PALETTE = {
  nightDeep: "#0B0505",
  night: "#0F0808",
  surface: "#1E0D10",
  raised: "#2E1216",
  maroon: "#7A1020",
  maroonBright: "#B3202F",
  amber: "#E39A2D",
  gold: "#F5B642",
  cream: "#F6E7C8",
  sand: "#CDB79A",
  stone: "#9A8670",
  borderStrong: "#8C7358",
  olive: "#8A9A3B",
  rose: "#E85A6B",
  leaf: "#A7B85A",
  teal: "#4FB6B0",
  orchid: "#B58CE6",
  white: "#FFFFFF",
  // Semantic compatibility aliases
  ivory: "#F6E7C8",
  soft: "#CDB79A",
  dim: "#9A8670",
  magenta: "#E85A6B",
  blue: "#B3202F",
  orange: "#E39A2D",
  violet: "#B58CE6",
  aqua: "#4FB6B0",
  red: "#E85A6B",
  magentaText: "#E85A6B",
  blueText: "#E39A2D",
  violetText: "#B58CE6",
} as const;

/** Compatibility alias pointing to canonical TRACES LION palette. */
export const NIGHT_PALETTE = LION_PALETTE;
