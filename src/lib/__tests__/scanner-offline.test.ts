import { describe, expect, it } from "vitest";
import { evaluateOfflineCheckIn, type ScannerRosterEntry } from "@/lib/scanner-offline";

const entries: ScannerRosterEntry[] = [
  {
    participantId: 1,
    participantCode: "TRACES27-00001",
    publicId: "TRACESTONE_27_84920144",
    fullName: "Meenakshi S",
    collegeName: "TCE Madurai",
    selectedEventSlugs: ["solo-singing", "quiz"],
    checkedInKeys: ["event_reporting:quiz"],
  },
];

describe("P5 Offline Check-In Roster Evaluation", () => {
  it("recognizes both TRACESTONE_27_XXXXXXXX and legacy TRACES27-XXXXX as VALID", () => {
    const res1 = evaluateOfflineCheckIn({
      entries,
      codeOrId: "tracestone_27_84920144",
      checkType: "event_reporting",
      eventSlug: "solo-singing",
    });
    expect(res1.status).toBe("success");
    expect(res1.message).toContain("VALID");

    const res2 = evaluateOfflineCheckIn({
      entries,
      codeOrId: "TRACES27-00001",
      checkType: "campus_gate",
    });
    expect(res2.status).toBe("success");
  });

  it("warns ALREADY CHECKED-IN and rejects unregistered or missing IDs as INVALID", () => {
    const dup = evaluateOfflineCheckIn({
      entries,
      codeOrId: "TRACESTONE_27_84920144",
      checkType: "event_reporting",
      eventSlug: "quiz",
    });
    expect(dup.status).toBe("warning");
    expect(dup.duplicate).toBe(true);
    expect(dup.message).toContain("ALREADY CHECKED-IN");

    const wrongEvent = evaluateOfflineCheckIn({
      entries,
      codeOrId: "TRACES27-00001",
      checkType: "event_reporting",
      eventSlug: "group-dance",
    });
    expect(wrongEvent.status).toBe("error");
    expect(wrongEvent.message).toContain("INVALID");

    const missing = evaluateOfflineCheckIn({
      entries,
      codeOrId: "TRACESTONE_27_99999999",
      checkType: "campus_gate",
    });
    expect(missing.status).toBe("error");
    expect(missing.message).toContain("INVALID");
  });
});
