// @vitest-environment node
import { describe, expect, it } from "vitest";
import {
  renderAdminSummaryPng,
  renderAdminTablePdf,
  renderParticipantIdCardPdf,
  renderParticipantIdCardPng,
  rowsToCsv,
} from "../admin/exports";

describe("P3 Admin-Only Server Document Generators (PDF / PNG / CSV)", () => {
  const sampleCard = {
    publicId: "TRACESTONE_27_84729103",
    fullName: "Nagasivanathan S N",
    collegeName: "Thiagarajar College of Engineering",
    department: "B.E. CSE",
    yearOfStudy: "3rd Year",
    entitlement: "tiered",
    paymentStatus: "paid",
    eventTitles: ["Solo Singing", "Debate"],
    qrValue: "signed.token.payload",
  };

  it("generates valid PDF and PNG participant ID cards for admins", async () => {
    const pdfBytes = await renderParticipantIdCardPdf(sampleCard);
    expect(Buffer.from(pdfBytes).subarray(0, 5).toString("ascii")).toBe("%PDF-");

    const pngBuffer = renderParticipantIdCardPng(sampleCard);
    expect(pngBuffer.subarray(0, 8)).toEqual(
      Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
    );
  });

  it("generates multi-format admin reports (PDF / PNG / CSV)", async () => {
    const pdf = await renderAdminTablePdf({
      title: "TRACES '27 Report",
      subtitle: "Test export",
      headers: ["ID", "Name"],
      rows: [["1", "Test Participant"]],
    });
    expect(Buffer.from(pdf).subarray(0, 5).toString("ascii")).toBe("%PDF-");

    const png = renderAdminSummaryPng({
      title: "TRACES '27 Summary",
      subtitle: "Test summary",
      lines: ["ID | Name", "1 | Test Participant"],
    });
    expect(png.subarray(0, 8)).toEqual(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));

    const csv = rowsToCsv(["ID", "Name"], [["1", 'Alice, "A"']]);
    expect(csv).toBe('ID,Name\r\n1,"Alice, ""A"""');
  });
});
