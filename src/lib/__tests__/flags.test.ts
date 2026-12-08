import { describe, expect, it } from "vitest";
import { getFeatureFlags, isLiveModeActive } from "../flags";

describe("feature flags", () => {
  it("switches live mode automatically at 2027-01-23 06:00 IST", () => {
    expect(isLiveModeActive("auto", new Date("2027-01-23T05:59:59+05:30"))).toBe(false);
    expect(isLiveModeActive("auto", new Date("2027-01-23T06:00:00+05:30"))).toBe(true);
    expect(isLiveModeActive("true", new Date("2026-01-01T00:00:00Z"))).toBe(true);
    expect(isLiveModeActive("false", new Date("2027-01-24T12:00:00+05:30"))).toBe(false);
  });

  it("returns safe default flags", () => {
    const flags = getFeatureFlags(new Date("2026-12-08T12:00:00+05:30"));
    expect(flags.registration).toBe(false);
    expect(flags.payments).toBe(false);
    expect(flags.myTrace).toBe(true);
    expect(flags.liveMode).toBe(false);
  });
});
