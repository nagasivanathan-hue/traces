import { describe, expect, it } from "vitest";
import { contrastRatio, DESIGN_PALETTE } from "../contrast";

describe("WCAG 2.1 AA contrast audit", () => {
  const normalTextPairs: Array<[string, string, string]> = [
    ["ink on ivory", DESIGN_PALETTE.ink, DESIGN_PALETTE.ivory],
    ["ink on paper", DESIGN_PALETTE.ink, DESIGN_PALETTE.paper],
    ["muted on ivory", DESIGN_PALETTE.muted, DESIGN_PALETTE.ivory],
    ["muted on paper", DESIGN_PALETTE.muted, DESIGN_PALETTE.paper],
    ["blue on ivory", DESIGN_PALETTE.blue, DESIGN_PALETTE.ivory],
    ["purple on ivory", DESIGN_PALETTE.purple, DESIGN_PALETTE.ivory],
    ["magentaDeep on ivory", DESIGN_PALETTE.magentaDeep, DESIGN_PALETTE.ivory],
    ["magentaDeep on paper", DESIGN_PALETTE.magentaDeep, DESIGN_PALETTE.paper],
    ["crimsonDeep on ivory", DESIGN_PALETTE.crimsonDeep, DESIGN_PALETTE.ivory],
    ["crimsonDeep on mint", DESIGN_PALETTE.crimsonDeep, DESIGN_PALETTE.mint],
    ["ivory on blue", DESIGN_PALETTE.ivory, DESIGN_PALETTE.blue],
    ["ivory on magentaDeep", DESIGN_PALETTE.ivory, DESIGN_PALETTE.magentaDeep],
    ["ivory on purple", DESIGN_PALETTE.ivory, DESIGN_PALETTE.purple],
    ["ivory on crimsonDeep", DESIGN_PALETTE.ivory, DESIGN_PALETTE.crimsonDeep],
    ["ink on gold", DESIGN_PALETTE.ink, DESIGN_PALETTE.gold],
    ["ink on orange", DESIGN_PALETTE.ink, DESIGN_PALETTE.orange],
    ["ink on mint", DESIGN_PALETTE.ink, DESIGN_PALETTE.mint],
    ["ink on teal", DESIGN_PALETTE.ink, DESIGN_PALETTE.teal],
    ["ivory on nightBg", DESIGN_PALETTE.ivory, DESIGN_PALETTE.nightBg],
    ["ivory on nightSurface", DESIGN_PALETTE.ivory, DESIGN_PALETTE.nightSurface],
    ["ivory on plum", DESIGN_PALETTE.ivory, DESIGN_PALETTE.plum],
    ["ivory on plumSurface", DESIGN_PALETTE.ivory, DESIGN_PALETTE.plumSurface],
    ["plumMuted on plum", DESIGN_PALETTE.plumMuted, DESIGN_PALETTE.plum],
    ["gold on plum", DESIGN_PALETTE.gold, DESIGN_PALETTE.plum],
    ["ink on coral", DESIGN_PALETTE.ink, DESIGN_PALETTE.coral],
  ];

  it.each(normalTextPairs)("%s meets WCAG AA (>= 4.5:1)", (_label, fg, bg) => {
    const ratio = contrastRatio(fg, bg);
    expect(ratio).toBeGreaterThanOrEqual(4.5);
  });

  const largeDisplayPairs: Array<[string, string, string]> = [
    ["magenta on ivory (large >=24px)", DESIGN_PALETTE.magenta, DESIGN_PALETTE.ivory],
    ["teal on ivory (graphics/large)", DESIGN_PALETTE.teal, DESIGN_PALETTE.ivory],
    ["crimson on mint (large >=18.67px bold)", DESIGN_PALETTE.crimson, DESIGN_PALETTE.mint],
  ];

  it.each(largeDisplayPairs)("%s meets WCAG AA large text (>= 3.0:1)", (_label, fg, bg) => {
    const ratio = contrastRatio(fg, bg);
    expect(ratio).toBeGreaterThanOrEqual(3.0);
  });
});
