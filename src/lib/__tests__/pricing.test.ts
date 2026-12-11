import { describe, expect, it } from "vitest";
import {
  BASE_FEE_PAISE,
  buildFeeFaqAnswer,
  buildFeeScheduleRows,
  buildFeeShortLine,
  calculateRegistrationFeePaise,
  EXTRA_EVENT_FEE_PAISE,
  formatInrFromPaise,
  formatIstTimestamp,
  INCLUDED_EVENTS,
  isAfterPricingCutover,
  validatePricingConfig,
} from "@/config/pricing";

describe("L1 & L2 registration pricing engine", () => {
  it.each([
    [1, 53100, "₹531"],
    [2, 53100, "₹531"],
    [3, 53100, "₹531"],
    [4, 53100, "₹531"],
    [5, 61000, "₹610"],
    [6, 68900, "₹689"],
    [7, 76800, "₹768"],
    [8, 84700, "₹847"],
    [9, 92600, "₹926"],
    [10, 100500, "₹1,005"],
  ])("computes %i event(s) = %i paise (%s)", (count, expectedPaise, expectedInr) => {
    const res = calculateRegistrationFeePaise({ eventCount: count, entitlement: "tiered" });
    expect(res.totalPaise).toBe(expectedPaise);
    expect(res.baseFeePaise).toBe(BASE_FEE_PAISE);
    expect(res.includedEvents).toBe(INCLUDED_EVENTS);
    expect(res.extraEventCount).toBe(Math.max(0, count - INCLUDED_EVENTS));
    expect(res.extraFeePaise).toBe(Math.max(0, count - INCLUDED_EVENTS) * EXTRA_EVENT_FEE_PAISE);
    expect(formatInrFromPaise(res.totalPaise)).toBe(expectedInr);
  });

  it("rejects 0 events or exceeding maxEvents", () => {
    expect(() => calculateRegistrationFeePaise({ eventCount: 0 })).toThrow();
    expect(() => calculateRegistrationFeePaise({ eventCount: -1 })).toThrow();
    expect(() => calculateRegistrationFeePaise({ eventCount: 11, maxEvents: 10 })).toThrow();
  });

  it("grandfathers legacy entitlement='all_events' payers at base fee for any allowed count", () => {
    const res = calculateRegistrationFeePaise({ eventCount: 8, entitlement: "all_events" });
    expect(res.extraEventCount).toBe(0);
    expect(res.extraFeePaise).toBe(0);
    expect(res.totalPaise).toBe(BASE_FEE_PAISE);
  });

  it("generates canonical fee copy respecting GST_INCLUSIVE", () => {
    expect(buildFeeShortLine(false)).toBe("₹531 for up to 4 events. Each additional event is just ₹79.");
    expect(buildFeeShortLine(true)).toBe(
      "₹531 for up to 4 events. Each additional event is just ₹79 (inclusive of GST)."
    );
    expect(buildFeeFaqAnswer(false)).toContain("4 events or fewer: ₹531");
    expect(buildFeeFaqAnswer(false)).toContain("8 events: ₹847");
    expect(buildFeeFaqAnswer(true)).toContain("(inclusive of GST)");

    const rows = buildFeeScheduleRows();
    expect(rows.map((row) => [row.label, row.totalFormatted])).toEqual([
      ["4 events or fewer", "₹531"],
      ["5 events", "₹610"],
      ["6 events", "₹689"],
      ["7 events", "₹768"],
      ["8 events", "₹847"],
    ]);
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
    expect(valid.idDigits).toBe(8);
    expect(() => validatePricingConfig({ pricingCutoverAt: "not-a-date" })).toThrow();
    expect(() => validatePricingConfig({ idDigits: 3 })).toThrow();
  });
});
