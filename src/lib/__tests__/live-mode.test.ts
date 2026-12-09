import { describe, expect, it } from "vitest";
import { isLiveModeActive } from "@/lib/flags";
import { computeLiveScheduleWindows } from "@/lib/live-mode";
import type { ScheduleSlot } from "@/data/schedule";

describe("P5 Event-Day Live Mode & IST Schedule Windows", () => {
  it("activates auto live mode strictly between 23 Jan 06:00 IST and 24 Jan 23:59:59 IST", () => {
    expect(isLiveModeActive("auto", new Date("2027-01-23T05:59:59+05:30"))).toBe(false);
    expect(isLiveModeActive("auto", new Date("2027-01-23T06:00:00+05:30"))).toBe(true);
    expect(isLiveModeActive("auto", new Date("2027-01-24T16:30:00+05:30"))).toBe(true);
    expect(isLiveModeActive("auto", new Date("2027-01-25T00:00:01+05:30"))).toBe(false);

    expect(isLiveModeActive("true", new Date("2026-12-09T12:00:00+05:30"))).toBe(true);
    expect(isLiveModeActive("false", new Date("2027-01-23T12:00:00+05:30"))).toBe(false);
  });

  it("extracts Happening Now and Up Next strips chronologically and ignores cancelled slots", () => {
    const slots: ScheduleSlot[] = [
      {
        id: "s1",
        day: 1,
        startIso: "2027-01-23T09:00:00+05:30",
        endIso: "2027-01-23T11:00:00+05:30",
        timeDisplay: "9:00 AM",
        title: "Morning Vocals",
        venue: "KS Auditorium",
      },
      {
        id: "s2",
        day: 1,
        startIso: "2027-01-23T10:30:00+05:30",
        endIso: "2027-01-23T12:30:00+05:30",
        timeDisplay: "10:30 AM",
        title: "Street Play",
        venue: "Open Air Stage",
        statusOverride: "cancelled",
      },
      {
        id: "s3",
        day: 1,
        startIso: "2027-01-23T11:30:00+05:30",
        endIso: "2027-01-23T13:00:00+05:30",
        timeDisplay: "11:30 AM",
        title: "Western Group Dance",
        venue: "Main Stage",
      },
    ];

    const win = computeLiveScheduleWindows(
      slots,
      new Date("2027-01-23T10:45:00+05:30")
    );
    expect(win.festDayLabel).toBe("Day 1 · 23 Jan 2027");
    expect(win.happeningNow.map((s) => s.title)).toEqual(["Morning Vocals"]);
    expect(win.upNext.map((s) => s.title)).toEqual(["Western Group Dance"]);
  });
});
