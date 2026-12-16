"use client";

export async function urlToDataUrl(url: string | null | undefined): Promise<string | null> {
  if (!url) return null;
  if (url.startsWith("data:")) return url;

  const res = await fetch(url, { credentials: "include", cache: "no-store" });
  if (!res.ok) return null;
  const blob = await res.blob();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === "string") resolve(reader.result);
      else reject(new Error("Failed to convert image to data URL."));
    };
    reader.onerror = () => reject(new Error("Failed to read image blob."));
    reader.readAsDataURL(blob);
  });
}

async function waitForImages(container: HTMLElement): Promise<void> {
  const imgs = Array.from(container.querySelectorAll("img"));
  await Promise.all(
    imgs.map(
      (img) =>
        new Promise<void>((resolve) => {
          if (img.complete && img.naturalWidth > 0) {
            resolve();
            return;
          }
          const done = () => resolve();
          img.addEventListener("load", done, { once: true });
          img.addEventListener("error", done, { once: true });
          setTimeout(done, 2500);
        })
    )
  );
}

export async function exportDualSideCardPng(options: {
  combinedNode: HTMLElement;
  filename: string;
}): Promise<void> {
  if (typeof document !== "undefined" && "fonts" in document) {
    await document.fonts.ready;
  }
  await waitForImages(options.combinedNode);
  const { toPng } = await import("html-to-image");
  const dataUrl = await toPng(options.combinedNode, {
    pixelRatio: 3,
    cacheBust: true,
    width: 1112,
    height: 856,
    backgroundColor: "#05070D",
  });
  const link = document.createElement("a");
  link.download = options.filename;
  link.href = dataUrl;
  link.click();
}

export async function exportTwoPageCardPdf(options: {
  frontNode: HTMLElement;
  backNode: HTMLElement;
  filename: string;
}): Promise<void> {
  if (typeof document !== "undefined" && "fonts" in document) {
    await document.fonts.ready;
  }
  await Promise.all([waitForImages(options.frontNode), waitForImages(options.backNode)]);

  const [{ toPng }, { jsPDF }] = await Promise.all([
    import("html-to-image"),
    import("jspdf"),
  ]);

  const [frontPng, backPng] = await Promise.all([
    toPng(options.frontNode, {
      pixelRatio: 3,
      cacheBust: true,
      width: 540,
      height: 856,
      backgroundColor: "#05070D",
    }),
    toPng(options.backNode, {
      pixelRatio: 3,
      cacheBust: true,
      width: 540,
      height: 856,
      backgroundColor: "#05070D",
    }),
  ]);

  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: [54, 85.6],
    compress: true,
  });

  doc.addImage(frontPng, "PNG", 0, 0, 54, 85.6, undefined, "FAST");
  doc.addPage([54, 85.6], "portrait");
  doc.addImage(backPng, "PNG", 0, 0, 54, 85.6, undefined, "FAST");
  doc.save(options.filename);
}

function drawCropMarks(
  doc: import("jspdf").jsPDF,
  x: number,
  y: number,
  w: number,
  h: number
) {
  const offset = 2.5;
  const len = 4;
  doc.setDrawColor(60, 60, 75);
  doc.setLineWidth(0.2);

  // Top-left
  doc.line(x - offset - len, y, x - offset, y);
  doc.line(x, y - offset - len, x, y - offset);
  // Top-right
  doc.line(x + w + offset, y, x + w + offset + len, y);
  doc.line(x + w, y - offset - len, x + w, y - offset);
  // Bottom-left
  doc.line(x - offset - len, y + h, x - offset, y + h);
  doc.line(x, y + h + offset, x, y + h + offset + len);
  // Bottom-right
  doc.line(x + w + offset, y + h, x + w + offset + len, y + h);
  doc.line(x + w, y + h + offset, x + w, y + h + offset + len);
}

export async function exportA4PrintSheetPdf(options: {
  frontNode: HTMLElement;
  backNode: HTMLElement;
  filename: string;
  label: string;
}): Promise<void> {
  if (typeof document !== "undefined" && "fonts" in document) {
    await document.fonts.ready;
  }
  await Promise.all([waitForImages(options.frontNode), waitForImages(options.backNode)]);

  const [{ toPng }, { jsPDF }] = await Promise.all([
    import("html-to-image"),
    import("jspdf"),
  ]);

  const [frontPng, backPng] = await Promise.all([
    toPng(options.frontNode, {
      pixelRatio: 3,
      cacheBust: true,
      width: 540,
      height: 856,
      backgroundColor: "#05070D",
    }),
    toPng(options.backNode, {
      pixelRatio: 3,
      cacheBust: true,
      width: 540,
      height: 856,
      backgroundColor: "#05070D",
    }),
  ]);

  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
    compress: true,
  });

  // A4 width = 210mm; two 54mm cards with 16mm gap => (210 - (54*2 + 16)) / 2 = 43mm left margin
  const cardW = 54;
  const cardH = 85.6;
  const gap = 16;
  const leftX = (210 - (cardW * 2 + gap)) / 2;
  const rightX = leftX + cardW + gap;
  const topY = 44;

  doc.setFontSize(10);
  doc.setTextColor(35, 35, 45);
  doc.text(`TRACES’27 — Official Participant ID Print Sheet (${options.label})`, 18, 22);
  doc.setFontSize(8);
  doc.setTextColor(100, 100, 115);
  doc.text("Trim Size: 54 x 85.6 mm (CR80 Portrait) · Print at 100% scale (Actual Size)", 18, 27.5);

  doc.setFontSize(7.5);
  doc.text("FRONT", leftX, topY - 6);
  doc.text("BACK", rightX, topY - 6);

  drawCropMarks(doc, leftX, topY, cardW, cardH);
  doc.addImage(frontPng, "PNG", leftX, topY, cardW, cardH, undefined, "FAST");

  drawCropMarks(doc, rightX, topY, cardW, cardH);
  doc.addImage(backPng, "PNG", rightX, topY, cardW, cardH, undefined, "FAST");

  doc.save(options.filename);
}
