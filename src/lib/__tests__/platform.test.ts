import { describe, expect, it } from "vitest";
import { computeCountdown } from "@/components/ui/Countdown";
import { eventsData, getEventsCountByCategory } from "@/data/events";
import { computeSlotStatus, scheduleData } from "@/data/schedule";
import { formatParticipantCode, isValidParticipantCode } from "@/lib/participant-id";
import { signPassPayload, verifySignedPass } from "@/lib/pass";
import { checkRateLimit, clearRateLimitBuckets } from "@/lib/rate-limit";
import {
  canAccessAdminDashboard,
  canManageRoles,
  canPublishResults,
  canScanEvent,
  resolveCoordinatorCollege,
} from "@/lib/rbac";
import { analyzeScheduleConflicts } from "@/lib/shortlist";

describe("events and schedule platform logic", () => {
  it("computes accurate event counts per category totaling 22", () => {
    const counts = getEventsCountByCategory();
    expect(counts["music-and-dance"]).toBe(6);
    expect(counts["theatre-and-stage"]).toBe(3);
    expect(counts["fine-arts"]).toBe(7);
    expect(counts["literary-competitions"]).toBe(4);
    expect(counts["other-competitions"]).toBe(2);
    const total = Object.values(counts).reduce((acc, n) => acc + n, 0);
    expect(total).toBe(22);
  });

  it("computes schedule slot statuses in IST across time boundaries and overrides", () => {
    const slot = scheduleData[0]!;
    expect(computeSlotStatus(slot, new Date("2027-01-23T08:00:00+05:30"))).toBe("upcoming");
    expect(computeSlotStatus(slot, new Date("2027-01-23T09:00:00+05:30"))).toBe("live");
    expect(computeSlotStatus(slot, new Date("2027-01-23T11:00:00+05:30"))).toBe("completed");
    expect(computeSlotStatus({ ...slot, statusOverride: "delayed" })).toBe("delayed");
    expect(computeSlotStatus({ ...slot, statusOverride: "cancelled" })).toBe("cancelled");
  });

  it("handles countdown before start, live, and after event end", () => {
    const start = "2027-01-23T08:30:00+05:30";
    const end = "2027-01-24T20:00:00+05:30";

    const before = computeCountdown(start, new Date("2027-01-22T08:30:00+05:30").getTime(), end);
    expect(before.days).toBe(1);
    expect(before.isLive).toBe(false);
    expect(before.isCompleted).toBe(false);

    const during = computeCountdown(start, new Date("2027-01-23T12:00:00+05:30").getTime(), end);
    expect(during.isLive).toBe(true);
    expect(during.isCompleted).toBe(false);

    const after = computeCountdown(start, new Date("2027-01-25T10:00:00+05:30").getTime(), end);
    expect(after.isLive).toBe(false);
    expect(after.isCompleted).toBe(true);
  });

  it("formats and validates TRACES27-XXXXX participant IDs", () => {
    expect(formatParticipantCode(1)).toBe("TRACES27-00001");
    expect(formatParticipantCode(42)).toBe("TRACES27-00042");
    expect(formatParticipantCode(123456)).toBe("TRACES27-123456");
    expect(isValidParticipantCode("traces27-00001")).toBe(true);
    expect(isValidParticipantCode("INVALID-1")).toBe(false);
    expect(() => formatParticipantCode(0)).toThrow();
  });

  it("signs and verifies pass payloads and rejects tampering", () => {
    const token = signPassPayload({
      passCode: "PASS-TRACES27-00001",
      regCode: "TRACES27-00001",
      holderName: "Ananya R",
      issuedAt: "2027-01-05T10:00:00.000Z",
    });
    const ok = verifySignedPass(token);
    expect(ok.valid).toBe(true);
    if (ok.valid) {
      expect(ok.payload.regCode).toBe("TRACES27-00001");
      expect(ok.payload.holderName).toBe("Ananya R");
    }

    const tampered = `${token.slice(0, -4)}AAAA`;
    const bad = verifySignedPass(tampered);
    expect(bad.valid).toBe(false);
  });

  it("detects 3-tier schedule conflicts (overlap error, transition buffer warning, clean)", () => {
    const base = eventsData[0]!;
    const a = {
      ...base,
      slug: "event-a",
      title: "Event A",
      day: 1 as const,
      venue: "Open Auditorium",
      startIso: "2027-01-23T10:00:00+05:30",
      endIso: "2027-01-23T11:30:00+05:30",
    };
    const bOverlap = {
      ...base,
      slug: "event-b",
      title: "Event B",
      day: 1 as const,
      venue: "B Halls",
      startIso: "2027-01-23T11:00:00+05:30",
      endIso: "2027-01-23T12:00:00+05:30",
    };
    const cTightBuffer = {
      ...base,
      slug: "event-c",
      title: "Event C",
      day: 1 as const,
      venue: "KS Auditorium",
      startIso: "2027-01-23T11:35:00+05:30",
      endIso: "2027-01-23T12:30:00+05:30",
    };
    const dSafe = {
      ...base,
      slug: "event-d",
      title: "Event D",
      day: 1 as const,
      venue: "KS Auditorium",
      startIso: "2027-01-23T14:00:00+05:30",
      endIso: "2027-01-23T15:30:00+05:30",
    };

    const red = analyzeScheduleConflicts([a, bOverlap], 15);
    expect(red.overallSeverity).toBe("overlap_error");
    expect(red.overlaps[0]?.overlapMinutes).toBe(30);

    const yellow = analyzeScheduleConflicts([a, cTightBuffer], 15);
    expect(yellow.overallSeverity).toBe("buffer_warning");
    expect(yellow.warnings[0]?.gapMinutes).toBe(5);

    const green = analyzeScheduleConflicts([a, dSafe], 15);
    expect(green.overallSeverity).toBe("none");
    expect(green.conflicts).toHaveLength(0);
  });

  it("enforces RBAC role scopes and rate limits accurately", () => {
    clearRateLimitBuckets();
    expect(checkRateLimit("test:ip", 2, 60_000, 1000).allowed).toBe(true);
    expect(checkRateLimit("test:ip", 2, 60_000, 1100).allowed).toBe(true);
    expect(checkRateLimit("test:ip", 2, 60_000, 1200).allowed).toBe(false);
    expect(checkRateLimit("test:ip", 2, 60_000, 62_000).allowed).toBe(true);

    const coord = [{ role: "event_coordinator", assignedEventSlug: "solo-singing" }];
    expect(canAccessAdminDashboard(coord)).toBe(true);
    expect(canScanEvent(coord, "solo-singing")).toBe(true);
    expect(canScanEvent(coord, "choreo-night")).toBe(false);
    expect(canPublishResults(coord)).toBe(false);
    expect(canManageRoles(coord)).toBe(false);

    const collegeCoord = [
      { role: "college_coordinator", assignedCollegeName: "Thiagarajar College of Engineering" },
    ];
    expect(canAccessAdminDashboard(collegeCoord)).toBe(false);
    expect(resolveCoordinatorCollege(collegeCoord)).toBe("Thiagarajar College of Engineering");
  });
});
