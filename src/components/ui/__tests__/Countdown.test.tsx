import { afterEach, describe, expect, it, vi } from "vitest";
import { act, render, screen } from "@testing-library/react";
import { siteConfig } from "@/config/site";
import { Countdown, computeCountdown } from "../Countdown";

describe("computeCountdown & <Countdown />", () => {
  const target = siteConfig.dates.startIso; // 2027-01-23T08:30:00+05:30

  afterEach(() => {
    vi.useRealTimers();
  });

  it("computes days, hours, minutes, and seconds accurately", () => {
    const now = new Date("2027-01-21T07:30:00+05:30").getTime();
    const result = computeCountdown(target, now);
    expect(result).toEqual({
      days: 2,
      hours: 1,
      minutes: 0,
      seconds: 0,
      isLive: false,
    });
  });

  it("renders countdown before fest start and switches to 'TRACES is live' during and after", () => {
    vi.useFakeTimers();

    // Before 23 Jan 2027 (tested using UTC instant equivalent to 2027-01-21T08:30:00+05:30)
    vi.setSystemTime(new Date("2027-01-21T03:00:00Z"));
    const { rerender } = render(<Countdown targetIso={target} />);
    expect(screen.getByText("02")).toBeInTheDocument();

    // At fest start (2027-01-23T08:30:00+05:30 = 03:00:00Z)
    act(() => {
      vi.setSystemTime(new Date("2027-01-23T03:00:00Z"));
      vi.advanceTimersByTime(1000);
    });
    rerender(<Countdown targetIso={target} />);
    expect(screen.getByRole("status")).toHaveTextContent("TRACES is live");

    // After fest ends (2027-01-25)
    act(() => {
      vi.setSystemTime(new Date("2027-01-25T10:00:00Z"));
      vi.advanceTimersByTime(1000);
    });
    expect(screen.getByRole("status")).toHaveTextContent("TRACES is live");
  });
});
