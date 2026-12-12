import { describe, expect, it } from "vitest";
import {
  analyzeLegacyCsv,
  buildLegacyDedupeKey,
  mapLegacyPaymentStatus,
  parseFlexibleDob,
} from "../registrations/legacy-import";

describe("Legacy Google Form CSV Import (L2 Grandfathering)", () => {
  const sampleCsv = [
    '"Full Name","Date of Birth","Mobile","College Name","Payment Status","Events","UTR"',
    '"Ananya S","15/03/2005","9876543210","Thiagarajar College of Engineering","paid","Solo Singing; Debate","UTR001"',
    '"Ananya S","2005-03-15","+91 98765 43210","Thiagarajar College of Engineering","paid","Solo Singing","UTR001"',
    '"Karthik R","2006-01-20","9123456789","Anna University CEG","pending","Quiz",""',
    '"Invalid Row","","123","","",""',
  ].join("\n");

  const mapping = {
    fullName: "Full Name",
    dob: "Date of Birth",
    mobile: "Mobile",
    collegeName: "College Name",
    paymentStatus: "Payment Status",
    events: "Events",
    utrReference: "UTR",
  };

  it("parses flexible DOB and payment status values accurately", () => {
    expect(parseFlexibleDob("15/03/2005")).toBe("2005-03-15");
    expect(parseFlexibleDob("2005-03-15")).toBe("2005-03-15");
    expect(mapLegacyPaymentStatus("Confirmed")).toBe("paid");
    expect(mapLegacyPaymentStatus("pending")).toBe("pending");
    expect(mapLegacyPaymentStatus("")).toBeNull();
  });

  it("deduplicates intra-CSV and DB records on mobile + DOB + normalized name during dry-run", async () => {
    const existingDbKeys = new Set([
      buildLegacyDedupeKey("+919123456789", "2006-01-20", "Karthik R"),
    ]);

    const dryRun = await analyzeLegacyCsv(sampleCsv, mapping, existingDbKeys);

    expect(dryRun.totalRows).toBe(4);
    expect(dryRun.validNewCount).toBe(1);
    expect(dryRun.duplicateCsvCount).toBe(1);
    expect(dryRun.duplicateDbCount).toBe(1);
    expect(dryRun.invalidCount).toBe(1);
    expect(dryRun.rows[0]?.eventSlugs).toContain("solo-singing");
    expect(dryRun.rows[0]?.paymentStatus).toBe("paid");
  });
});
