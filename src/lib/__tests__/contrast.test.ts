import { describe, expect, it } from "vitest";
import { contrastRatio, DESIGN_PALETTE } from "../contrast";

describe("WCAG 2.1 AA contrast audit", () => {
  const normalTextPairs: Array<[string, string, string]> = [
    ["ink on ivory (16.1:1)", DESIGN_PALETTE.ink, DESIGN_PALETTE.ivory],
    ["ink on paper (14.7:1)", DESIGN_PALETTE.ink, DESIGN_PALETTE.paper],
    ["ink on white card", DESIGN_PALETTE.ink, DESIGN_PALETTE.white],
    ["muted on ivory (5.9:1)", DESIGN_PALETTE.muted, DESIGN_PALETTE.ivory],
    ["muted on paper", DESIGN_PALETTE.muted, DESIGN_PALETTE.paper],
    ["blue on ivory (9.3:1)", DESIGN_PALETTE.blue, DESIGN_PALETTE.ivory],
    ["blueHover on ivory", DESIGN_PALETTE.blueHover, DESIGN_PALETTE.ivory],
    ["bluePress on ivory", DESIGN_PALETTE.bluePress, DESIGN_PALETTE.ivory],
    ["blue on blueTint", DESIGN_PALETTE.blue, DESIGN_PALETTE.blueTint],
    ["purple on ivory (7.2:1)", DESIGN_PALETTE.purple, DESIGN_PALETTE.ivory],
    ["magentaDeep on ivory (5.6:1)", DESIGN_PALETTE.magentaDeep, DESIGN_PALETTE.ivory],
    ["magentaDeep on paper", DESIGN_PALETTE.magentaDeep, DESIGN_PALETTE.paper],
    ["crimson on ivory (4.7:1)", DESIGN_PALETTE.crimson, DESIGN_PALETTE.ivory],
    ["ink on crimsonTint (error banners/chips)", DESIGN_PALETTE.ink, DESIGN_PALETTE.crimsonTint],
    ["white on blue (9.8:1)", DESIGN_PALETTE.white, DESIGN_PALETTE.blue],
    ["white on purple (7.5:1)", DESIGN_PALETTE.white, DESIGN_PALETTE.purple],
    ["white on magentaDeep (5.9:1)", DESIGN_PALETTE.white, DESIGN_PALETTE.magentaDeep],
    ["white on magentaHover #B7126E (6.3:1)", DESIGN_PALETTE.white, DESIGN_PALETTE.magentaHover],
    ["white on magentaPress #890E53", DESIGN_PALETTE.white, DESIGN_PALETTE.magentaPress],
    ["white on tealDeep (5.2:1)", DESIGN_PALETTE.white, DESIGN_PALETTE.tealDeep],
    ["white on crimson", DESIGN_PALETTE.white, DESIGN_PALETTE.crimson],
    ["ink on gold (9.4:1)", DESIGN_PALETTE.ink, DESIGN_PALETTE.gold],
    ["ink on goldLight", DESIGN_PALETTE.ink, DESIGN_PALETTE.goldLight],
    ["ink on orange (7.4:1)", DESIGN_PALETTE.ink, DESIGN_PALETTE.orange],
    ["ink on mint (12.1:1)", DESIGN_PALETTE.ink, DESIGN_PALETTE.mint],
    ["ink on teal (4.8:1)", DESIGN_PALETTE.ink, DESIGN_PALETTE.teal],
    ["ivory on ink", DESIGN_PALETTE.ivory, DESIGN_PALETTE.ink],
    ["ivory on night (17.6:1)", DESIGN_PALETTE.ivory, DESIGN_PALETTE.night],
    ["ivory on surface", DESIGN_PALETTE.ivory, DESIGN_PALETTE.surface],
    ["gold on night (10.3:1)", DESIGN_PALETTE.gold, DESIGN_PALETTE.night],
    ["gold on ink", DESIGN_PALETTE.gold, DESIGN_PALETTE.ink],
  ];

  it.each(normalTextPairs)("%s meets WCAG AA (>= 4.5:1)", (_label, fg, bg) => {
    const ratio = contrastRatio(fg, bg);
    expect(ratio).toBeGreaterThanOrEqual(4.5);
  });

  const largeDisplayPairs: Array<[string, string, string]> = [
    ["magenta on ivory (>=24px / graphics, 4.1:1)", DESIGN_PALETTE.magenta, DESIGN_PALETTE.ivory],
    ["teal on ivory (graphics/large, 3.3:1)", DESIGN_PALETTE.teal, DESIGN_PALETTE.ivory],
    ["white on magenta (>=19px bold, 4.4:1)", DESIGN_PALETTE.white, DESIGN_PALETTE.magenta],
    ["white on teal (>=19px bold, 3.5:1)", DESIGN_PALETTE.white, DESIGN_PALETTE.teal],
    ["crimson on mint (Ribbon >=19px bold, 3.54:1)", DESIGN_PALETTE.crimson, DESIGN_PALETTE.mint],
  ];

  it.each(largeDisplayPairs)("%s meets WCAG AA large text (>= 3.0:1)", (_label, fg, bg) => {
    const ratio = contrastRatio(fg, bg);
    expect(ratio).toBeGreaterThanOrEqual(3.0);
  });

  it("blocks orange and gold as text directly on ivory", () => {
    expect(contrastRatio(DESIGN_PALETTE.orange, DESIGN_PALETTE.ivory)).toBeLessThan(3.0);
    expect(contrastRatio(DESIGN_PALETTE.gold, DESIGN_PALETTE.ivory)).toBeLessThan(3.0);
  });
});
