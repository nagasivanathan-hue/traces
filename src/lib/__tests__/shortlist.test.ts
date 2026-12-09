import { describe, expect, it } from "vitest";
import { eventsOverlap, findShortlistClashes } from "../shortlist";
import type { EventItem } from "@/data/events";

function makeEvent(overrides: Partial<EventItem>): EventItem {
  return {
    slug: "ev-a",
    categorySlug: "music-and-dance",
    title: "Event A",
    tagline: "Tagline",
    description: "Description",
    mode: "solo",
    teamSize: { min: 1, max: 1 },
    day: 1,
    rules: [],
    coordinators: [],
    ...overrides,
  };
}

describe("shortlist overlap & clash detection", () => {
  it("detects overlapping events on the same day", () => {
    const a = makeEvent({
      slug: "a",
      startIso: "2027-01-23T10:00:00+05:30",
      endIso: "2027-01-23T12:00:00+05:30",
    });
    const b = makeEvent({
      slug: "b",
      startIso: "2027-01-23T11:30:00+05:30",
      endIso: "2027-01-23T13:00:00+05:30",
    });
    expect(eventsOverlap(a, b)).toBe(true);
    expect(findShortlistClashes([a, b])).toHaveLength(1);
  });

  it("treats back-to-back or different-day events as non-overlapping", () => {
    const a = makeEvent({
      slug: "a",
      day: 1,
      startIso: "2027-01-23T10:00:00+05:30",
      endIso: "2027-01-23T12:00:00+05:30",
    });
    const b = makeEvent({
      slug: "b",
      day: 1,
      startIso: "2027-01-23T12:00:00+05:30",
      endIso: "2027-01-23T14:00:00+05:30",
    });
    const c = makeEvent({
      slug: "c",
      day: 2,
      startIso: "2027-01-24T10:00:00+05:30",
      endIso: "2027-01-24T12:00:00+05:30",
    });
    expect(eventsOverlap(a, b)).toBe(false);
    expect(eventsOverlap(a, c)).toBe(false);
    expect(findShortlistClashes([a, b, c])).toHaveLength(0);
  });
});
