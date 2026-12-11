import { afterEach, describe, expect, it } from "vitest";
import { resetEnvCache } from "../env";
import { getFeatureFlags, isLiveModeActive } from "../flags";

describe("feature flags & Zod env validation", () => {
  const originalBrand = process.env.BRAND_WORDMARK;
  const originalPayments = process.env.ENABLE_PAYMENTS;
  const originalReg = process.env.ENABLE_NEW_REGISTRATION;

  afterEach(() => {
    if (originalBrand === undefined) delete process.env.BRAND_WORDMARK;
    else process.env.BRAND_WORDMARK = originalBrand;
    if (originalPayments === undefined) delete process.env.ENABLE_PAYMENTS;
    else process.env.ENABLE_PAYMENTS = originalPayments;
    if (originalReg === undefined) delete process.env.ENABLE_NEW_REGISTRATION;
    else process.env.ENABLE_NEW_REGISTRATION = originalReg;
    resetEnvCache();
  });

  it("switches live mode automatically at 2027-01-23 06:00 IST", () => {
    expect(isLiveModeActive("auto", new Date("2027-01-23T05:59:59+05:30"))).toBe(false);
    expect(isLiveModeActive("auto", new Date("2027-01-23T06:00:00+05:30"))).toBe(true);
    expect(isLiveModeActive("true", new Date("2026-01-01T00:00:00Z"))).toBe(true);
    expect(isLiveModeActive("false", new Date("2027-01-24T12:00:00+05:30"))).toBe(false);
  });

  it("returns safe default flags including BRAND_WORDMARK='poster'", () => {
    resetEnvCache();
    const flags = getFeatureFlags(new Date("2026-12-08T12:00:00+05:30"));
    expect(flags.registration).toBe(false);
    expect(flags.newRegistration).toBe(false);
    expect(flags.payments).toBe(false);
    expect(flags.paymentMode).toBe("test");
    expect(flags.brandWordmark).toBe("poster");
    expect(flags.myTrace).toBe(true);
    expect(flags.liveMode).toBe(false);
    expect(flags.maintenanceMode).toBe(false);
  });

  it("supports BRAND_WORDMARK='lion' and ENABLE_PAYMENTS='test'|'live'", () => {
    process.env.BRAND_WORDMARK = "lion";
    process.env.ENABLE_PAYMENTS = "live";
    resetEnvCache();
    const flags = getFeatureFlags();
    expect(flags.brandWordmark).toBe("lion");
    expect(flags.payments).toBe(true);
    expect(flags.paymentMode).toBe("live");
  });
});
