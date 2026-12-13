import { afterEach, describe, expect, it, vi } from "vitest";
import { act, render, screen } from "@testing-library/react";
import { HandprintLoader } from "../HandprintLoader";

describe("HandprintLoader", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("stays visually hidden before 500ms and displays after delay with status role", () => {
    vi.useFakeTimers();
    render(<HandprintLoader delayMs={500} />);

    const status = screen.getByRole("status");
    expect(status.className).toContain("opacity-0");

    act(() => {
      vi.advanceTimersByTime(499);
    });
    expect(status.className).toContain("opacity-0");

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(status.className).toContain("opacity-100");
    expect(status).toHaveAttribute("aria-live", "polite");
    expect(status.querySelector(".animate-orbit-cw")).toBeTruthy();
    expect(status.querySelector(".animate-orbit-ccw")).toBeTruthy();
    expect(status.querySelectorAll(".animate-eq-bar")).toHaveLength(4);
    expect(screen.getByText("Loading TRACES 2027…").className).toContain("sr-only");
  });
});
