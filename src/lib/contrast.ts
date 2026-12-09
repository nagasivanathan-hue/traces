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
 * Light/Print/QR immutable palette (always used for @media print, printable PDF cards, and QR white patches).
 */
export const DESIGN_PALETTE = {
  white: "#FFFFFF",
  ivory: "#FBF9F4",
  paper: "#F3EFE6",
  ink: "#141A3C",
  muted: "#5B607A",
  blue: "#1D2DBA",
  blueHover: "#172495",
  bluePress: "#111B70",
  blueTint: "#E8EAF8",
  magenta: "#E5178A",
  magentaDeep: "#C0126F",
  magentaHover: "#B7126E",
  magentaPress: "#890E53",
  magentaTint: "#FCE8F3",
  gold: "#F4B81E",
  goldLight: "#FFD866",
  goldTint: "#FEF8E8",
  orange: "#F7941D",
  orangeTint: "#FEF4E8",
  teal: "#12998E",
  tealDeep: "#0E7A72",
  tealTint: "#E7F5F4",
  purple: "#6A2BC8",
  purpleHover: "#5522A0",
  purpleTint: "#F0EAFA",
  crimson: "#D7263D",
  crimsonTint: "#FBE9EC",
  mint: "#A9E5E1",
  night: "#0A0B1E",
  surface: "#14163A",
} as const;

/**
 * P6 "TRACES NIGHT" official dark theme palette (single source of truth for runtime metadata, OG cards & WCAG checks).
 */
export const NIGHT_PALETTE = {
  nightDeep: "#06071A",
  night: "#0A0B1E",
  surface: "#14163A",
  raised: "#1D2050",
  borderStrong: "#6B71A6",
  ivory: "#FBF9F4",
  soft: "#C4C7E3",
  dim: "#8E93BA",
  magenta: "#FF2D9B",
  blue: "#4D63FF",
  orange: "#FF8A1F",
  gold: "#FFC62E",
  violet: "#9158FF",
  aqua: "#22D9C9",
  red: "#FF4057",
  magentaText: "#FF6FB8",
  blueText: "#8C9BFF",
  violetText: "#B79CFF",
  white: "#FFFFFF",
} as const;
