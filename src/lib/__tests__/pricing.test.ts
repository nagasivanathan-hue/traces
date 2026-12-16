import { describe, expect, it } from "vitest";
import {
  BASE_FEE_PAISE,
  buildFeeFaqAnswer,
  buildFeeShortLine,
  calculateRegistrationFeePaise,
  formatInrFromPaise,
  formatIstTimestamp,
  INCLUDED_EVENTS,
  isAfterPricingCutover,
  MAX_EVENTS_PER_PARTICIPANT,
  REGISTRATION_FEE,
  REGISTRATION_FEE_DISPLAY,
  validatePricingConfig,
} from "@/config/pricing";

describe("Registration pricing engine (flat ₹531 ONLY for all events)", () => {
  it.each([
    [1, 53100, "₹531"],
    [2, 53100, "₹531"],
    [4, 53100, "₹531"],
    [8, 53100, "₹531"],
    [22, 53100, "₹531"],
  ])("computes flat fee for %i event(s) = %i paise (%s)", (count, expectedPaise, expectedInr) => {
    const res = calculateRegistrationFeePaise({ eventCount: count, entitlement: "flat" });
    expect(res.totalPaise).toBe(expectedPaise);
    expect(res.baseFeePaise).toBe(BASE_FEE_PAISE);
    expect(res.includedEvents).toBe(INCLUDED_EVENTS);
    expect(formatInrFromPaise(res.totalPaise)).toBe(expectedInr);
    expect(REGISTRATION_FEE).toBe(531);
    expect(REGISTRATION_FEE_DISPLAY).toBe("₹531 ONLY");
    expect(MAX_EVENTS_PER_PARTICIPANT).toBe(22);
  });

  it("rejects 0 events or exceeding all 22 competitions", () => {
    expect(() => calculateRegistrationFeePaise({ eventCount: 0 })).toThrow();
    expect(() => calculateRegistrationFeePaise({ eventCount: -1 })).toThrow();
    expect(() => calculateRegistrationFeePaise({ eventCount: 23 })).toThrow();
  });

  it("grandfathers legacy entitlement='all_events' payers at base fee", () => {
    const res = calculateRegistrationFeePaise({ eventCount: 8, entitlement: "all_events" });
    expect(res.totalPaise).toBe(BASE_FEE_PAISE);
  });

  it("generates canonical fee copy respecting GST_INCLUSIVE without ₹79 tiers", () => {
    expect(buildFeeShortLine(false)).toBe("₹531 ONLY · All events included.");
    expect(buildFeeShortLine(true)).toBe(
      "₹531 ONLY (inclusive of GST) · All events included."
    );
    expect(buildFeeFaqAnswer(false)).toContain("₹531 ONLY");
    expect(buildFeeFaqAnswer(false)).not.toContain("79");
    expect(buildFeeFaqAnswer(true)).toContain("(inclusive of GST)");
  });

  it("evaluates pricing cutover and formats IST timestamps accurately", () => {
    const cutover = "2026-12-20T00:00:00+05:30";
    expect(isAfterPricingCutover(new Date("2026-12-19T18:29:59Z"), cutover)).toBe(false);
    expect(isAfterPricingCutover(new Date("2026-12-19T18:30:00Z"), cutover)).toBe(true);
    expect(formatIstTimestamp("2027-01-23T03:00:00Z")).toContain("08:30");
    expect(formatIstTimestamp("2027-01-23T03:00:00Z")).toContain("IST");
  });

  it("validates pricing & ID config with Zod", () => {
    const valid = validatePricingConfig({ pricingCutoverAt: "2026-12-26T00:00:00+05:30" });
    expect(valid.baseFeePaise).toBe(53100);
    expect(valid.maxEventsPerParticipant).toBe(22);
    expect(() => validatePricingConfig({ pricingCutoverAt: "not-a-date" })).toThrow();
    expect(() => validatePricingConfig({ idDigits: 3 })).toThrow();
  });
});
