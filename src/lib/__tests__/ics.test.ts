import { describe, expect, it } from "vitest";
import { buildFestivalIcs, buildSingleEventIcs } from "../ics";
import type { EventItem } from "@/data/events";

describe("ICS calendar builders", () => {
  it("builds a valid VCALENDAR for TRACES 2027", () => {
    const ics = buildFestivalIcs();
    expect(ics).toContain("BEGIN:VCALENDAR");
    expect(ics).toContain("END:VCALENDAR");
    expect(ics).toContain("BEGIN:VEVENT");
    expect(ics).toContain("UID:traces-2027-festival@traces.tce.edu");
    expect(ics).toContain("SUMMARY:TRACES 2027");
    expect(ics).toContain("DTSTART:20270123T030000Z");
    expect(ics).toContain("DTEND:20270124T143000Z");
  });

  it("escapes special characters and uses event timings when present", () => {
    const sample: EventItem = {
      slug: "solo-singing",
      categorySlug: "music-and-dance",
      title: "Solo Singing, Classical",
      tagline: "Vocal showcase",
      description: "Line one\nLine two; details",
      mode: "solo",
      teamSize: { min: 1, max: 1 },
      day: 1,
      startIso: "2027-01-23T10:00:00+05:30",
      endIso: "2027-01-23T12:00:00+05:30",
      venue: "Main Auditorium",
      rules: [],
      coordinators: [],
    };
    const ics = buildSingleEventIcs(sample);
    expect(ics).toContain("SUMMARY:Solo Singing\\, Classical — TRACES 2027");
    expect(ics).toContain("DESCRIPTION:Line one\\nLine two\\; details");
    expect(ics).toContain("DTSTART:20270123T043000Z");
    expect(ics).toContain("DTEND:20270123T063000Z");
  });
});
