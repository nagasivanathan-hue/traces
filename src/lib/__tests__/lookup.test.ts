// @vitest-environment node
import { describe, expect, it } from "vitest";
import {
  constantTimeMatchDob,
  deriveEventCompletionStatus,
  GENERIC_LOOKUP_ERROR,
  isValidLookupParticipantId,
  LOOKUP_COOKIE_NAME,
  maskMobileNumber,
  signLookupSessionToken,
  verifyLookupSessionToken,
} from "../lookup";

describe("P3 Lookup — Constant-Time DOB, Session Cookie, Masking & Status Model", () => {
  it("validates L3 public IDs and grandfathered TRACES27 codes", () => {
    expect(isValidLookupParticipantId("TRACESTONE_27_48291034")).toBe(true);
    expect(isValidLookupParticipantId("TRACES27-00001")).toBe(true);
    expect(isValidLookupParticipantId("INVALID-1")).toBe(false);
    expect(GENERIC_LOOKUP_ERROR).toBe("Details don't match");
    expect(LOOKUP_COOKIE_NAME).toBe("traces27_lookup_session");
  });

  it("matches DOB in constant time and masks mobile numbers strictly", () => {
    expect(constantTimeMatchDob("2005-05-10", "2005-05-10")).toBe(true);
    expect(constantTimeMatchDob("2005-05-11", "2005-05-10")).toBe(false);
    expect(constantTimeMatchDob("2005-05-10", null)).toBe(false);

    expect(maskMobileNumber("+919876501234")).toBe("+91 ••••••1234");
    expect(maskMobileNumber("9876543210")).toBe("+91 ••••••3210");
  });

  it("signs and verifies short-lived 15-minute httpOnly session tokens", () => {
    const startMs = Date.parse("2027-01-23T09:00:00Z");
    const token = signLookupSessionToken(42, "TRACESTONE_27_12345678", startMs);

    expect(verifyLookupSessionToken(token, startMs + 60_000)).toMatchObject({
      pid: 42,
      publicId: "TRACESTONE_27_12345678",
    });

    // Tampered signature fails
    expect(
      verifyLookupSessionToken(token.slice(0, -1) + (token.endsWith("A") ? "B" : "A"), startMs)
    ).toBeNull();

    // Expired after 15 minutes
    expect(verifyLookupSessionToken(token, startMs + 16 * 60_000)).toBeNull();
  });

  it("requires BOTH event end time AND admin completion status to mark Completed", () => {
    const startsAtIso = "2027-01-23T10:00:00+05:30";
    const endsAtIso = "2027-01-23T12:00:00+05:30";

    // Before start -> Upcoming
    expect(
      deriveEventCompletionStatus({
        startsAtIso,
        endsAtIso,
        participationStatus: "registered",
        now: new Date("2027-01-23T09:00:00+05:30"),
      })
    ).toBe("Upcoming");

    // During event even if marked completed early -> Awaiting update
    expect(
      deriveEventCompletionStatus({
        startsAtIso,
        endsAtIso,
        participationStatus: "completed",
        now: new Date("2027-01-23T11:30:00+05:30"),
      })
    ).toBe("Awaiting update");

    // Ended, but admin has NOT marked completed -> Awaiting update
    expect(
      deriveEventCompletionStatus({
        startsAtIso,
        endsAtIso,
        participationStatus: "participated",
        now: new Date("2027-01-23T13:00:00+05:30"),
      })
    ).toBe("Awaiting update");

    // Ended AND admin marked completed -> Completed
    expect(
      deriveEventCompletionStatus({
        startsAtIso,
        endsAtIso,
        participationStatus: "completed",
        now: new Date("2027-01-23T13:00:00+05:30"),
      })
    ).toBe("Completed");
  });
});
