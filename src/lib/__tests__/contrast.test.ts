import { describe, expect, it } from "vitest";
import { contrastRatio, DESIGN_PALETTE, LION_PALETTE } from "../contrast";

describe("WCAG 2.1 AA contrast audit (TRACES LION + Print Cream)", () => {
  const lionTextPairs: Array<[string, string, string]> = [
    ["cream on night (~16.2:1)", LION_PALETTE.cream, LION_PALETTE.night],
    ["cream on surface (~15.3:1)", LION_PALETTE.cream, LION_PALETTE.surface],
    ["cream on raised (~14.2:1)", LION_PALETTE.cream, LION_PALETTE.raised],
    ["sand on night (~10.2:1)", LION_PALETTE.sand, LION_PALETTE.night],
    ["sand on surface (~9.7:1)", LION_PALETTE.sand, LION_PALETTE.surface],
    ["sand on raised (~8.9:1)", LION_PALETTE.sand, LION_PALETTE.raised],
    ["stone on night (~5.7:1)", LION_PALETTE.stone, LION_PALETTE.night],
    ["stone on surface (~5.4:1)", LION_PALETTE.stone, LION_PALETTE.surface],
    ["stone on raised (~5.0:1)", LION_PALETTE.stone, LION_PALETTE.raised],
    ["gold on night (~11.0:1)", LION_PALETTE.gold, LION_PALETTE.night],
    ["gold on surface (~10.4:1)", LION_PALETTE.gold, LION_PALETTE.surface],
    ["gold on raised (~9.6:1)", LION_PALETTE.gold, LION_PALETTE.raised],
    ["amber on night (~8.4:1)", LION_PALETTE.amber, LION_PALETTE.night],
    ["amber on surface (~8.0:1)", LION_PALETTE.amber, LION_PALETTE.surface],
    ["amber on raised (~7.4:1)", LION_PALETTE.amber, LION_PALETTE.raised],
    ["olive on night (~6.4:1)", LION_PALETTE.olive, LION_PALETTE.night],
    ["olive on surface (~6.0:1)", LION_PALETTE.olive, LION_PALETTE.surface],
    ["olive on raised (~5.6:1)", LION_PALETTE.olive, LION_PALETTE.raised],
    ["rose on night (~5.8:1)", LION_PALETTE.rose, LION_PALETTE.night],
    ["rose on surface (~5.5:1)", LION_PALETTE.rose, LION_PALETTE.surface],
    ["rose on raised (~5.0:1)", LION_PALETTE.rose, LION_PALETTE.raised],
    ["leaf on night (>= 7:1)", LION_PALETTE.leaf, LION_PALETTE.night],
    ["teal on night (>= 7:1)", LION_PALETTE.teal, LION_PALETTE.night],
    ["orchid on night (>= 7:1)", LION_PALETTE.orchid, LION_PALETTE.night],
    // Text on fills
    ["cream on maroon (~8.9:1)", LION_PALETTE.cream, LION_PALETTE.maroon],
    ["cream on maroonBright (~5.4:1)", LION_PALETTE.cream, LION_PALETTE.maroonBright],
    ["night on gold (~11.0:1)", LION_PALETTE.night, LION_PALETTE.gold],
    ["night on amber (~8.4:1)", LION_PALETTE.night, LION_PALETTE.amber],
    ["night on rose", LION_PALETTE.night, LION_PALETTE.rose],
    ["night on leaf", LION_PALETTE.night, LION_PALETTE.leaf],
    ["night on teal", LION_PALETTE.night, LION_PALETTE.teal],
    ["night on orchid", LION_PALETTE.night, LION_PALETTE.orchid],
    // Print & QR immutable pairs
    ["print ink on cream", DESIGN_PALETTE.ink, DESIGN_PALETTE.cream],
    ["print ink on white QR patch", DESIGN_PALETTE.ink, DESIGN_PALETTE.white],
  ];

  it.each(lionTextPairs)("%s meets WCAG AA (>= 4.5:1)", (_label, fg, bg) => {
    expect(contrastRatio(fg, bg)).toBeGreaterThanOrEqual(4.5);
  });

  it("verifies category accents >= 7.0:1 on night for leaf, teal, and orchid", () => {
    expect(contrastRatio(LION_PALETTE.leaf, LION_PALETTE.night)).toBeGreaterThanOrEqual(7.0);
    expect(contrastRatio(LION_PALETTE.teal, LION_PALETTE.night)).toBeGreaterThanOrEqual(7.0);
    expect(contrastRatio(LION_PALETTE.orchid, LION_PALETTE.night)).toBeGreaterThanOrEqual(7.0);
  });

  it("enforces border-strong >= 4.0:1 UI boundary contrast on surface and night", () => {
    expect(contrastRatio(LION_PALETTE.borderStrong, LION_PALETTE.night)).toBeGreaterThanOrEqual(4.0);
    expect(contrastRatio(LION_PALETTE.borderStrong, LION_PALETTE.surface)).toBeGreaterThanOrEqual(4.0);
  });

  it("forbids maroon / maroon-bright as text on dark and forbids cream / white on gold or amber fills", () => {
    expect(contrastRatio(LION_PALETTE.maroon, LION_PALETTE.night)).toBeLessThan(3.0);
    expect(contrastRatio(LION_PALETTE.maroonBright, LION_PALETTE.surface)).toBeLessThan(3.5);
    expect(contrastRatio(LION_PALETTE.cream, LION_PALETTE.gold)).toBeLessThan(3.0);
    expect(contrastRatio(LION_PALETTE.white, LION_PALETTE.gold)).toBeLessThan(3.0);
    expect(contrastRatio(LION_PALETTE.cream, LION_PALETTE.amber)).toBeLessThan(3.0);
    expect(contrastRatio(LION_PALETTE.white, LION_PALETTE.amber)).toBeLessThan(3.0);
  });
});
