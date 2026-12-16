import fs from "node:fs";
import path from "node:path";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";

const ROOT = process.cwd();
const RULEBOOKS_DIR = path.join(ROOT, "public", "rulebooks");
const BACKUP_ORIG_DIR = path.join(ROOT, ".backups", "rulebooks-orig");
const TRACES_LOGO_PATH = path.join(ROOT, "public", "brand", "traces-logo.png");
const TCE_LOGO_PATH = path.join(ROOT, "public", "brand", "tce-logo.png");

const SPLIT_DANCE_SPECS = [
  { filename: "groovex.pdf", title: "GROOVEX Rulebook", pageIndices: [0, 1, 2, 5] },
  { filename: "dynamix.pdf", title: "DYNAMIX Rulebook", pageIndices: [0, 1, 3, 5] },
  { filename: "tarang.pdf", title: "TARANG Rulebook", pageIndices: [0, 1, 4, 5] },
];

const FOOTER_LINE =
  "Thiagarajar College of Engineering · Shristhi Cultural Association · 23 & 24 Jan 2027 · +91 90032 14100 · tracescultural@gmail.com";

const MAROON = rgb(0.18, 0.04, 0.07);
const DEEP_BG = rgb(0.08, 0.03, 0.04);
const GOLD = rgb(0.84, 0.67, 0.29);
const CREAM = rgb(0.98, 0.95, 0.89);

function ensureBackups() {
  fs.mkdirSync(BACKUP_ORIG_DIR, { recursive: true });
  const generatedSet = new Set(SPLIT_DANCE_SPECS.map((s) => s.filename));
  for (const file of fs.readdirSync(RULEBOOKS_DIR)) {
    if (!file.endsWith(".pdf") || generatedSet.has(file)) continue;
    const origBackup = path.join(BACKUP_ORIG_DIR, file);
    if (!fs.existsSync(origBackup)) {
      fs.copyFileSync(path.join(RULEBOOKS_DIR, file), origBackup);
    }
  }
}

async function createSplitPdfBytes(dancePdfBytes, pageIndices) {
  const srcDoc = await PDFDocument.load(dancePdfBytes);
  const splitDoc = await PDFDocument.create();
  const validIndices = pageIndices.filter((idx) => idx >= 0 && idx < srcDoc.getPageCount());
  const copied = await splitDoc.copyPages(srcDoc, validIndices);
  for (const page of copied) {
    splitDoc.addPage(page);
  }
  return Buffer.from(await splitDoc.save());
}

async function stampRulebookPdf(sourceBytes, docTitle, tracesLogoBytes, tceLogoBytes) {
  const srcDoc = await PDFDocument.load(sourceBytes);
  const outDoc = await PDFDocument.create();

  outDoc.setAuthor("TRACES Cultural");
  outDoc.setCreator("Thiagarajar College of Engineering · Shristhi Cultural Association · TRACES’27");
  outDoc.setProducer("TRACES’27 Rulebook Pipeline");
  outDoc.setTitle(`TRACES’27 — ${docTitle}`);
  outDoc.setSubject("Official Competition Rulebook · 23 & 24 January 2027");

  const italicBrandFont = await outDoc.embedFont(StandardFonts.TimesRomanBoldItalic);
  const regularFont = await outDoc.embedFont(StandardFonts.Helvetica);
  const boldFont = await outDoc.embedFont(StandardFonts.HelveticaBold);

  const tracesImg = await outDoc.embedPng(tracesLogoBytes);
  const tceImg = await outDoc.embedPng(tceLogoBytes);

  const totalPages = srcDoc.getPageCount();

  for (let i = 0; i < totalPages; i++) {
    const srcPage = srcDoc.getPage(i);
    const { width, height } = srcPage.getSize();
    const headerHeight = Math.max(46, Math.round(height * 0.082));
    const footerHeight = Math.max(32, Math.round(height * 0.052));
    const bodyAvailHeight = height - headerHeight - footerHeight;
    const scale = Math.min(0.95, bodyAvailHeight / height);
    const scaledW = width * scale;
    const scaledH = height * scale;
    const offsetX = (width - scaledW) / 2;
    const offsetY = footerHeight + (bodyAvailHeight - scaledH) / 2;

    const outPage = outDoc.addPage([width, height]);
    const embeddedPage = await outDoc.embedPage(srcPage);
    outPage.drawPage(embeddedPage, {
      x: offsetX,
      y: offsetY,
      width: scaledW,
      height: scaledH,
    });

    // Uniform header bar
    const headerY = height - headerHeight;
    outPage.drawRectangle({
      x: 0,
      y: headerY,
      width,
      height: headerHeight,
      color: MAROON,
    });
    outPage.drawLine({
      start: { x: 0, y: headerY },
      end: { x: width, y: headerY },
      thickness: Math.max(1.2, width * 0.002),
      color: GOLD,
    });

    const padX = Math.max(18, width * 0.038);
    const tracesH = headerHeight * 0.68;
    const tracesW = (tracesImg.width / tracesImg.height) * tracesH;
    outPage.drawImage(tracesImg, {
      x: padX,
      y: headerY + (headerHeight - tracesH) / 2,
      width: tracesW,
      height: tracesH,
    });

    const brandText = "TRACES’27";
    const brandSize = Math.max(15, headerHeight * 0.36);
    outPage.drawText(brandText, {
      x: padX + tracesW + Math.max(8, width * 0.015),
      y: headerY + (headerHeight - brandSize * 0.72) / 2,
      size: brandSize,
      font: italicBrandFont,
      color: GOLD,
    });

    // White pill behind TCE crest/wordmark for crisp readability on dark maroon header
    const tceH = headerHeight * 0.56;
    const tceW = (tceImg.width / tceImg.height) * tceH;
    const pillPadX = tceH * 0.28;
    const pillPadY = tceH * 0.14;
    const tcePillX = width - padX - tceW - pillPadX * 2;
    const tcePillY = headerY + (headerHeight - (tceH + pillPadY * 2)) / 2;
    outPage.drawRectangle({
      x: tcePillX,
      y: tcePillY,
      width: tceW + pillPadX * 2,
      height: tceH + pillPadY * 2,
      color: rgb(0.99, 0.98, 0.96),
      borderColor: GOLD,
      borderWidth: 0.75,
    });
    outPage.drawImage(tceImg, {
      x: tcePillX + pillPadX,
      y: tcePillY + pillPadY,
      width: tceW,
      height: tceH,
    });

    // Uniform footer bar
    outPage.drawRectangle({
      x: 0,
      y: 0,
      width,
      height: footerHeight,
      color: DEEP_BG,
    });
    outPage.drawLine({
      start: { x: 0, y: footerHeight },
      end: { x: width, y: footerHeight },
      thickness: Math.max(1, width * 0.0016),
      color: GOLD,
    });

    const footerSize = Math.max(7.2, Math.min(11, width * 0.0125));
    const pageLabel = `Page ${i + 1} of ${totalPages}`;
    const pageLabelWidth = boldFont.widthOfTextAtSize(pageLabel, footerSize);
    const textY = (footerHeight - footerSize * 0.75) / 2;

    outPage.drawText(FOOTER_LINE, {
      x: padX,
      y: textY,
      size: footerSize,
      font: regularFont,
      color: CREAM,
    });
    outPage.drawText(pageLabel, {
      x: width - padX - pageLabelWidth,
      y: textY,
      size: footerSize,
      font: boldFont,
      color: GOLD,
    });
  }

  return Buffer.from(await outDoc.save());
}

async function main() {
  if (!fs.existsSync(TRACES_LOGO_PATH) || !fs.existsSync(TCE_LOGO_PATH)) {
    throw new Error("Missing brand PNGs in public/brand/ (traces-logo.png or tce-logo.png)");
  }

  const tracesLogoBytes = fs.readFileSync(TRACES_LOGO_PATH);
  const tceLogoBytes = fs.readFileSync(TCE_LOGO_PATH);

  ensureBackups();

  const danceOrigPath = path.join(BACKUP_ORIG_DIR, "dance-events.pdf");
  const danceOrigBytes = fs.readFileSync(danceOrigPath);

  for (const spec of SPLIT_DANCE_SPECS) {
    const splitBytes = await createSplitPdfBytes(danceOrigBytes, spec.pageIndices);
    const stamped = await stampRulebookPdf(splitBytes, spec.title, tracesLogoBytes, tceLogoBytes);
    fs.writeFileSync(path.join(RULEBOOKS_DIR, spec.filename), stamped);
    console.log(`Split & branded ${spec.filename} (pages: ${spec.pageIndices.map((n) => n + 1).join(",")})`);
  }

  for (const file of fs.readdirSync(BACKUP_ORIG_DIR)) {
    if (!file.endsWith(".pdf")) continue;
    const origBytes = fs.readFileSync(path.join(BACKUP_ORIG_DIR, file));
    const title = file.replace(/\.pdf$/, "").replace(/-/g, " ").toUpperCase();
    const stamped = await stampRulebookPdf(origBytes, title, tracesLogoBytes, tceLogoBytes);
    fs.writeFileSync(path.join(RULEBOOKS_DIR, file), stamped);
    console.log(`Branded ${file}`);
  }

  console.log("All rulebooks branded cleanly.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
