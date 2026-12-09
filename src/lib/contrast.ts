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

export const DESIGN_PALETTE = {
  ivory: "#FBF9F4",
  paper: "#F3EFE6",
  ink: "#141A3C",
  muted: "#5B607A",
  plum: "#241134",
  plumSurface: "#311947",
  plumMuted: "#D5CCE2",
  charcoal: "#181822",
  blue: "#1D2DBA",
  magenta: "#E5178A",
  magentaDeep: "#C0126F",
  coral: "#FF5A5F",
  gold: "#F4B81E",
  orange: "#F7941D",
  teal: "#12998E",
  purple: "#6A2BC8",
  crimson: "#D7263D",
  crimsonDeep: "#9E1428",
  mint: "#A9E5E1",
  nightBg: "#0E1030",
  nightSurface: "#181B45",
} as const;
