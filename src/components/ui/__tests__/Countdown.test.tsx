import { describe, expect, it } from "vitest";
import { computeCountdown } from "../Countdown";

describe("computeCountdown", () => {
  const target = "2027-01-23T09:00:00+05:30";

  it("computes days, hours, minutes, and seconds accurately", () => {
    const now = new Date("2027-01-21T08:00:00+05:30").getTime();
    const result = computeCountdown(target, now);
    expect(result).toEqual({
      days: 2,
      hours: 1,
      minutes: 0,
      seconds: 0,
      isLive: false,
    });
  });

  it("switches to isLive once target is reached", () => {
    const now = new Date("2027-01-23T09:00:00+05:30").getTime();
    expect(computeCountdown(target, now).isLive).toBe(true);
  });
});
