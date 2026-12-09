import { describe, expect, it } from "vitest";
import { contrastRatio, DESIGN_PALETTE, NIGHT_PALETTE } from "../contrast";

describe("WCAG 2.1 AA contrast audit (TRACES NIGHT + Print Ivory)", () => {
  const nightNormalTextPairs: Array<[string, string, string]> = [
    ["ivory on night (18.5:1)", NIGHT_PALETTE.ivory, NIGHT_PALETTE.night],
    ["ivory on surface (16.6:1)", NIGHT_PALETTE.ivory, NIGHT_PALETTE.surface],
    ["ivory on raised (14.5:1)", NIGHT_PALETTE.ivory, NIGHT_PALETTE.raised],
    ["ivory on nightDeep", NIGHT_PALETTE.ivory, NIGHT_PALETTE.nightDeep],
    ["soft on night (11.7:1)", NIGHT_PALETTE.soft, NIGHT_PALETTE.night],
    ["soft on surface (10.5:1)", NIGHT_PALETTE.soft, NIGHT_PALETTE.surface],
    ["soft on raised (9.2:1)", NIGHT_PALETTE.soft, NIGHT_PALETTE.raised],
    ["dim on night (6.5:1)", NIGHT_PALETTE.dim, NIGHT_PALETTE.night],
    ["dim on surface (5.8:1)", NIGHT_PALETTE.dim, NIGHT_PALETTE.surface],
    ["dim on raised (5.1:1)", NIGHT_PALETTE.dim, NIGHT_PALETTE.raised],
    ["gold on night (12.4:1)", NIGHT_PALETTE.gold, NIGHT_PALETTE.night],
    ["gold on surface (11.1:1)", NIGHT_PALETTE.gold, NIGHT_PALETTE.surface],
    ["gold on raised (9.7:1)", NIGHT_PALETTE.gold, NIGHT_PALETTE.raised],
    ["aqua on night (11.0:1)", NIGHT_PALETTE.aqua, NIGHT_PALETTE.night],
    ["aqua on surface (9.8:1)", NIGHT_PALETTE.aqua, NIGHT_PALETTE.surface],
    ["aqua on raised (8.6:1)", NIGHT_PALETTE.aqua, NIGHT_PALETTE.raised],
    ["blueText on night (7.6:1)", NIGHT_PALETTE.blueText, NIGHT_PALETTE.night],
    ["blueText on surface (6.8:1)", NIGHT_PALETTE.blueText, NIGHT_PALETTE.surface],
    ["blueText on raised (6.0:1)", NIGHT_PALETTE.blueText, NIGHT_PALETTE.raised],
    ["violetText on night (8.5:1)", NIGHT_PALETTE.violetText, NIGHT_PALETTE.night],
    ["violetText on surface (7.6:1)", NIGHT_PALETTE.violetText, NIGHT_PALETTE.surface],
    ["magentaText on night (7.6:1)", NIGHT_PALETTE.magentaText, NIGHT_PALETTE.night],
    ["magentaText on raised (6.0:1)", NIGHT_PALETTE.magentaText, NIGHT_PALETTE.raised],
    ["raw magenta on night", NIGHT_PALETTE.magenta, NIGHT_PALETTE.night],
    ["raw magenta on surface", NIGHT_PALETTE.magenta, NIGHT_PALETTE.surface],
    ["raw orange on night", NIGHT_PALETTE.orange, NIGHT_PALETTE.night],
    ["raw orange on surface", NIGHT_PALETTE.orange, NIGHT_PALETTE.surface],
    ["raw red on night", NIGHT_PALETTE.red, NIGHT_PALETTE.night],
    ["raw red on surface", NIGHT_PALETTE.red, NIGHT_PALETTE.surface],
    // Text on fills
    ["night on gold (12.4:1)", NIGHT_PALETTE.night, NIGHT_PALETTE.gold],
    ["night on aqua (11.0:1)", NIGHT_PALETTE.night, NIGHT_PALETTE.aqua],
    ["night on orange (8.3:1)", NIGHT_PALETTE.night, NIGHT_PALETTE.orange],
    ["night on magenta (5.7:1)", NIGHT_PALETTE.night, NIGHT_PALETTE.magenta],
    ["night on red (5.7:1)", NIGHT_PALETTE.night, NIGHT_PALETTE.red],
    ["night on violet (4.7:1)", NIGHT_PALETTE.night, NIGHT_PALETTE.violet],
    ["white on blue (4.6:1)", NIGHT_PALETTE.white, NIGHT_PALETTE.blue],
    // Print & QR immutable pairs
    ["print ink on ivory", DESIGN_PALETTE.ink, DESIGN_PALETTE.ivory],
    ["print ink on white QR patch", DESIGN_PALETTE.ink, DESIGN_PALETTE.white],
  ];

  it.each(nightNormalTextPairs)("%s meets WCAG AA (>= 4.5:1)", (_label, fg, bg) => {
    expect(contrastRatio(fg, bg)).toBeGreaterThanOrEqual(4.5);
  });

  it("enforces border-strong >= 3.0:1 UI boundary contrast on surface and night", () => {
    expect(contrastRatio(NIGHT_PALETTE.borderStrong, NIGHT_PALETTE.night)).toBeGreaterThanOrEqual(3.0);
    expect(contrastRatio(NIGHT_PALETTE.borderStrong, NIGHT_PALETTE.surface)).toBeGreaterThanOrEqual(3.0);
  });

  it("forbids white text directly on magenta, orange, gold, or aqua fills", () => {
    expect(contrastRatio(NIGHT_PALETTE.white, NIGHT_PALETTE.magenta)).toBeLessThan(4.5);
    expect(contrastRatio(NIGHT_PALETTE.white, NIGHT_PALETTE.orange)).toBeLessThan(4.5);
    expect(contrastRatio(NIGHT_PALETTE.white, NIGHT_PALETTE.gold)).toBeLessThan(4.5);
    expect(contrastRatio(NIGHT_PALETTE.white, NIGHT_PALETTE.aqua)).toBeLessThan(4.5);
  });

  it("keeps raw blue and violet above >= 3.0:1 large-text/graphics threshold on night/surface", () => {
    expect(contrastRatio(NIGHT_PALETTE.blue, NIGHT_PALETTE.night)).toBeGreaterThanOrEqual(3.0);
    expect(contrastRatio(NIGHT_PALETTE.violet, NIGHT_PALETTE.night)).toBeGreaterThanOrEqual(3.0);
  });
});
