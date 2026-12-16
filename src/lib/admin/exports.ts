import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import QRCode from "qrcode";
import { siteConfig } from "@/config/site";
import { DESIGN_PALETTE } from "@/lib/contrast";
import { RasterCanvas } from "./png-raster";

export interface AdminParticipantCardPayload {
  publicId: string;
  fullName: string;
  collegeName: string;
  department: string | null;
  yearOfStudy: string | null;
  entitlement: string;
  paymentStatus: string;
  eventTitles: string[];
  qrValue: string;
}

export async function renderParticipantIdCardPdf(
  card: AdminParticipantCardPayload
): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.setAuthor(siteConfig.orgName);
  doc.setCreator(siteConfig.orgName);
  doc.setTitle(`${siteConfig.name} Official Participant Card — ${card.publicId}`);
  const page = doc.addPage([600, 360]);
  const fontBold = await doc.embedFont(StandardFonts.HelveticaBold);
  const fontRegular = await doc.embedFont(StandardFonts.Helvetica);

  // Print-friendly ivory surface
  page.drawRectangle({ x: 0, y: 0, width: 600, height: 360, color: rgb(0.984, 0.976, 0.957) });
  // Blue top stripe & gold rule
  page.drawRectangle({ x: 0, y: 344, width: 600, height: 16, color: rgb(0.114, 0.176, 0.729) });
  page.drawRectangle({ x: 0, y: 339, width: 600, height: 5, color: rgb(0.957, 0.722, 0.118) });

  page.drawText(`${siteConfig.name} — OFFICIAL PARTICIPANT CARD`, {
    x: 28,
    y: 310,
    size: 14,
    font: fontBold,
    color: rgb(0.078, 0.102, 0.235),
  });
  page.drawText(`${siteConfig.college} · ${siteConfig.presentedBy} · ${siteConfig.orgName}`, {
    x: 28,
    y: 292,
    size: 9,
    font: fontRegular,
    color: rgb(0.357, 0.376, 0.478),
  });

  page.drawText(card.publicId, {
    x: 28,
    y: 254,
    size: 20,
    font: fontBold,
    color: rgb(0.753, 0.071, 0.435),
  });
  page.drawText(card.fullName, {
    x: 28,
    y: 224,
    size: 16,
    font: fontBold,
    color: rgb(0.078, 0.102, 0.235),
  });
  page.drawText(card.collegeName.slice(0, 56), {
    x: 28,
    y: 202,
    size: 11,
    font: fontRegular,
    color: rgb(0.357, 0.376, 0.478),
  });
  if (card.department || card.yearOfStudy) {
    page.drawText([card.department, card.yearOfStudy].filter(Boolean).join(" · ").slice(0, 56), {
      x: 28,
      y: 185,
      size: 10,
      font: fontRegular,
      color: rgb(0.357, 0.376, 0.478),
    });
  }

  const packageLabel =
    card.entitlement === "all_events"
      ? "Legacy pass (all events)"
      : "All-events pass (INR 531 ONLY)";
  page.drawText(`Package: ${packageLabel} · Status: ${card.paymentStatus.toUpperCase()}`, {
    x: 28,
    y: 155,
    size: 10,
    font: fontBold,
    color: rgb(0.114, 0.176, 0.729),
  });

  const eventsSummary =
    card.eventTitles.length > 0
      ? `Events (${card.eventTitles.length}): ${card.eventTitles.join(", ")}`.slice(0, 110)
      : "Events: None mapped";
  page.drawText(eventsSummary, {
    x: 28,
    y: 132,
    size: 9,
    font: fontRegular,
    color: rgb(0.078, 0.102, 0.235),
  });

  // High-contrast QR patch (dark on white)
  const qrPng = await QRCode.toBuffer(card.qrValue, {
    type: "png",
    errorCorrectionLevel: "Q",
    margin: 2,
    width: 220,
    color: { dark: DESIGN_PALETTE.ink, light: DESIGN_PALETTE.white },
  });
  const embeddedQr = await doc.embedPng(qrPng);
  page.drawRectangle({ x: 422, y: 120, width: 150, height: 150, color: rgb(1, 1, 1) });
  page.drawImage(embeddedQr, { x: 427, y: 125, width: 140, height: 140 });

  page.drawText(`${siteConfig.dates.display} · ${siteConfig.venue}`, {
    x: 28,
    y: 28,
    size: 9,
    font: fontRegular,
    color: rgb(0.357, 0.376, 0.478),
  });

  return doc.save();
}

export function renderParticipantIdCardPng(card: AdminParticipantCardPayload): Buffer {
  const canvas = new RasterCanvas(880, 500, DESIGN_PALETTE.cream);
  canvas.fillRect(0, 0, 880, 20, DESIGN_PALETTE.maroon);
  canvas.fillRect(0, 20, 880, 6, DESIGN_PALETTE.gold);
  canvas.fillRect(0, 26, 880, 92, DESIGN_PALETTE.paper);

  canvas.drawText(`${siteConfig.name} - OFFICIAL PARTICIPANT PASS`, 32, 52, 3, DESIGN_PALETTE.ink);
  canvas.drawText(`${siteConfig.dates.displayShort} - ${siteConfig.venue}`, 32, 86, 2, DESIGN_PALETTE.muted);

  canvas.drawText(card.publicId, 32, 152, 4, DESIGN_PALETTE.maroonBright);
  canvas.drawText(card.fullName, 32, 206, 3, DESIGN_PALETTE.ink);
  canvas.drawText(card.collegeName.slice(0, 38), 32, 248, 2, DESIGN_PALETTE.muted);
  canvas.drawText(
    `STATUS: ${card.paymentStatus.toUpperCase()} (${card.entitlement === "all_events" ? "LEGACY" : "TIERED"})`,
    32,
    290,
    2,
    DESIGN_PALETTE.maroon
  );
  canvas.drawText(`EVENTS: ${card.eventTitles.length}`, 32, 328, 2, DESIGN_PALETTE.ink);

  canvas.drawQrMatrix(card.qrValue, 610, 145, 230);
  return canvas.toPngBuffer();
}

export async function renderAdminTablePdf(options: {
  title: string;
  subtitle: string;
  headers: string[];
  rows: string[][];
}): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.setAuthor(siteConfig.orgName);
  doc.setCreator(siteConfig.orgName);
  doc.setTitle(options.title);
  const fontBold = await doc.embedFont(StandardFonts.HelveticaBold);
  const fontRegular = await doc.embedFont(StandardFonts.Helvetica);

  let page = doc.addPage([842, 595]); // Landscape A4
  let y = 550;

  const drawHeader = () => {
    page.drawRectangle({ x: 0, y: 585, width: 842, height: 10, color: rgb(0.114, 0.176, 0.729) });
    page.drawText(options.title, { x: 32, y, size: 16, font: fontBold, color: rgb(0.078, 0.102, 0.235) });
    y -= 18;
    page.drawText(options.subtitle, { x: 32, y, size: 9, font: fontRegular, color: rgb(0.357, 0.376, 0.478) });
    y -= 24;
    page.drawText(options.headers.join("  |  ").slice(0, 130), {
      x: 32,
      y,
      size: 9,
      font: fontBold,
      color: rgb(0.114, 0.176, 0.729),
    });
    y -= 16;
  };

  drawHeader();

  for (const row of options.rows) {
    if (y < 42) {
      page = doc.addPage([842, 595]);
      y = 550;
      drawHeader();
    }
    page.drawText(row.join("  |  ").slice(0, 135), {
      x: 32,
      y,
      size: 8.5,
      font: fontRegular,
      color: rgb(0.078, 0.102, 0.235),
    });
    y -= 14;
  }

  return doc.save();
}

export function renderAdminSummaryPng(options: {
  title: string;
  subtitle: string;
  lines: string[];
}): Buffer {
  const height = Math.max(360, 180 + options.lines.slice(0, 14).length * 28);
  const canvas = new RasterCanvas(960, height, DESIGN_PALETTE.cream);
  canvas.fillRect(0, 0, 960, 18, DESIGN_PALETTE.maroon);
  canvas.fillRect(0, 18, 960, 6, DESIGN_PALETTE.gold);
  canvas.fillRect(0, 24, 960, 86, DESIGN_PALETTE.paper);
  canvas.drawText(options.title.slice(0, 44), 28, 44, 3, DESIGN_PALETTE.ink);
  canvas.drawText(options.subtitle.slice(0, 68), 28, 78, 2, DESIGN_PALETTE.muted);

  let y = 136;
  for (const line of options.lines.slice(0, 14)) {
    canvas.drawText(line.slice(0, 72), 28, y, 2, DESIGN_PALETTE.ink);
    y += 28;
  }
  return canvas.toPngBuffer();
}

export function rowsToCsv(headers: string[], rows: Array<Array<string | number | null | undefined>>): string {
  const esc = (v: string | number | null | undefined) => {
    const s = v == null ? "" : String(v);
    return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [
    headers.map(esc).join(","),
    ...rows.map((r) => r.map(esc).join(",")),
  ].join("\r\n");
}
