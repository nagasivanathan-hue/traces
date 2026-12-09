"use client";

import { useEffect, useState } from "react";
import { Download, FileDown, Share2, ShieldCheck } from "lucide-react";
import { TracesWordmark } from "@/components/graphics";
import { Badge, Card, useToast } from "@/components/ui";
import { siteConfig } from "@/config/site";
import { DESIGN_PALETTE } from "@/lib/contrast";

function readCssToken(token: string, fallback: string): string {
  if (typeof document === "undefined") return fallback;
  const val = getComputedStyle(document.documentElement).getPropertyValue(token).trim();
  return val || fallback;
}

export interface DigitalPassData {
  participantCode: string;
  fullName: string;
  collegeName: string;
  department?: string | null;
  yearOfStudy?: string | null;
  profileImageUrl?: string | null;
  registeredEvents: string[];
  passCode: string;
  signedToken: string;
  status: string;
}

export function DigitalPassCard({ pass }: { pass: DigitalPassData }) {
  const { pushToast } = useToast();
  const [qrDataUrl, setQrDataUrl] = useState<string>("");
  const [exporting, setExporting] = useState<"png" | "pdf" | null>(null);

  useEffect(() => {
    let active = true;
    import("qrcode")
      .then((QR) =>
        QR.default.toDataURL(pass.signedToken, {
          errorCorrectionLevel: "Q",
          margin: 2,
          width: 320,
          color: { dark: DESIGN_PALETTE.ink, light: DESIGN_PALETTE.white },
        })
      )
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        // Fallback handled in UI
      });
    return () => {
      active = false;
    };
  }, [pass.signedToken]);

  const drawPassCanvas = async (): Promise<HTMLCanvasElement> => {
    const ivory = readCssToken("--ivory", DESIGN_PALETTE.ivory);
    const paper = readCssToken("--paper", DESIGN_PALETTE.paper);
    const ink = readCssToken("--ink", DESIGN_PALETTE.ink);
    const muted = readCssToken("--muted", DESIGN_PALETTE.muted);
    const blue = readCssToken("--blue", DESIGN_PALETTE.blue);
    const magentaDeep = readCssToken("--magenta-deep", DESIGN_PALETTE.magentaDeep);
    const gold = readCssToken("--gold", DESIGN_PALETTE.gold);

    const QR = await import("qrcode");
    const highResQr = await QR.default.toDataURL(pass.signedToken, {
      errorCorrectionLevel: "Q",
      margin: 2,
      width: 360,
      color: { dark: ink, light: DESIGN_PALETTE.white },
    });

    const canvas = document.createElement("canvas");
    canvas.width = 960;
    canvas.height = 560;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas context unavailable");

    // Print-friendly ivory card base
    ctx.fillStyle = ivory;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Role stripe (Participant = --blue) & gold trim
    ctx.fillStyle = blue;
    ctx.fillRect(0, 0, canvas.width, 16);
    ctx.fillStyle = gold;
    ctx.fillRect(0, 16, canvas.width, 6);

    // Light header band
    ctx.fillStyle = paper;
    ctx.fillRect(0, 22, canvas.width, 118);

    ctx.fillStyle = ink;
    ctx.font = "bold 38px sans-serif";
    ctx.fillText(`${siteConfig.name} 2027`, 44, 78);
    ctx.fillStyle = muted;
    ctx.font = "600 18px sans-serif";
    ctx.fillText(`${siteConfig.presentedBy} · ${siteConfig.college}`, 44, 112);

    // Date & venue top-right
    ctx.fillStyle = blue;
    ctx.font = "bold 20px monospace";
    ctx.fillText(siteConfig.dates.displayShort, 680, 76);
    ctx.fillStyle = ink;
    ctx.font = "600 16px sans-serif";
    ctx.fillText(siteConfig.venue, 680, 110);

    // Left details
    ctx.fillStyle = muted;
    ctx.font = "bold 16px monospace";
    ctx.fillText("OFFICIAL PARTICIPANT PASS", 44, 194);
    ctx.fillStyle = magentaDeep;
    ctx.font = "bold 36px monospace";
    ctx.fillText(pass.participantCode, 44, 236);

    ctx.fillStyle = ink;
    ctx.font = "bold 34px sans-serif";
    ctx.fillText(pass.fullName, 44, 298);

    ctx.fillStyle = muted;
    ctx.font = "600 22px sans-serif";
    ctx.fillText(pass.collegeName, 44, 338);

    const deptLine = [pass.department, pass.yearOfStudy].filter(Boolean).join(" · ");
    if (deptLine) {
      ctx.font = "500 18px sans-serif";
      ctx.fillText(deptLine, 44, 372);
    }

    ctx.fillStyle = ink;
    ctx.font = "bold 16px sans-serif";
    ctx.fillText("REGISTERED EVENTS:", 44, 426);
    ctx.fillStyle = muted;
    ctx.font = "500 17px sans-serif";
    const eventsText =
      pass.registeredEvents.length > 0
        ? pass.registeredEvents.slice(0, 5).join(", ")
        : "General Festival Pass";
    ctx.fillText(eventsText.slice(0, 58), 44, 456);

    // High-contrast QR Code on white (never tinted)
    const qrImg = new Image();
    qrImg.src = highResQr;
    await new Promise<void>((resolve, reject) => {
      qrImg.onload = () => resolve();
      qrImg.onerror = () => reject(new Error("Failed to render QR"));
    });
    ctx.fillStyle = DESIGN_PALETTE.white;
    ctx.fillRect(628, 178, 284, 284);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2;
    ctx.strokeRect(628, 178, 284, 284);
    ctx.drawImage(qrImg, 642, 192, 256, 256);

    ctx.fillStyle = ink;
    ctx.font = "bold 15px monospace";
    ctx.fillText(pass.passCode, 668, 492);

    ctx.fillStyle = muted;
    ctx.font = "500 14px sans-serif";
    ctx.fillText("Official Digital Pass · Carry valid College ID for gate verification", 44, 526);

    return canvas;
  };

  const handleDownloadPng = async () => {
    setExporting("png");
    try {
      const canvas = await drawPassCanvas();
      const dataUrl = canvas.toDataURL("image/png");
      const link = document.createElement("a");
      link.href = dataUrl;
      link.download = `${pass.participantCode}-pass.png`;
      link.click();
      pushToast("Digital Pass PNG downloaded.", "success");
    } catch {
      pushToast("Unable to generate PNG pass.", "error");
    } finally {
      setExporting(null);
    }
  };

  const handleDownloadPdf = async () => {
    setExporting("pdf");
    try {
      const [{ PDFDocument }, canvas] = await Promise.all([
        import("pdf-lib"),
        drawPassCanvas(),
      ]);
      const pngDataUrl = canvas.toDataURL("image/png");
      const pngBytes = await fetch(pngDataUrl).then((r) => r.arrayBuffer());
      const pdfDoc = await PDFDocument.create();
      const page = pdfDoc.addPage([960, 560]);
      const pngImage = await pdfDoc.embedPng(pngBytes);
      page.drawImage(pngImage, { x: 0, y: 0, width: 960, height: 560 });
      const pdfBytes = await pdfDoc.save();
      const blob = new Blob([new Uint8Array(pdfBytes)], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${pass.participantCode}-pass.pdf`;
      link.click();
      URL.revokeObjectURL(url);
      pushToast("Digital Pass PDF downloaded.", "success");
    } catch {
      pushToast("Unable to generate PDF pass.", "error");
    } finally {
      setExporting(null);
    }
  };

  const handleShare = async () => {
    const shareText = `${siteConfig.name} 2027 Digital Pass · ${pass.fullName} (${pass.participantCode}) · ${pass.collegeName}`;
    try {
      if (navigator.share) {
        await navigator.share({
          title: `${siteConfig.name} 2027 Digital Pass`,
          text: shareText,
          url: window.location.href,
        });
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(shareText);
        pushToast("Pass details copied to clipboard.", "success");
      }
    } catch {
      // User dismissed share sheet
    }
  };

  return (
    <Card className="overflow-hidden border border-[var(--border-strong)] p-0 shadow-[var(--shadow-2)]">
      {/* Role Stripe (Participant = --blue) + Light Print-Friendly Header */}
      <div className="h-2 w-full bg-[var(--blue)]" aria-hidden="true" />
      <div className="border-b border-[var(--border-subtle)] bg-[var(--paper)] px-6 py-5 text-[var(--ink)]">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-28">
              <TracesWordmark textured={false} label={`${siteConfig.name} 2027`} />
            </div>
            <div>
              <p className="font-[family-name:var(--font-mono)] text-xs font-bold tracking-widest text-[var(--blue)] uppercase">
                Official Participant Pass
              </p>
              <p className="text-xs text-[var(--muted)]">
                {siteConfig.presentedBy} · {siteConfig.collegeShort}
              </p>
            </div>
          </div>
          <Badge tone="gold">{siteConfig.dates.displayShort}</Badge>
        </div>
      </div>

      {/* Card Body */}
      <div className="grid gap-6 bg-[var(--ivory)] p-6 md:grid-cols-12 md:items-center">
        <div className="space-y-4 md:col-span-8">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-[family-name:var(--font-mono)] text-2xl font-extrabold tracking-wide text-[var(--magenta-deep)]">
              {pass.participantCode}
            </span>
            <Badge tone={pass.status === "verified" ? "teal" : "blue"}>
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{pass.status}</span>
            </Badge>
          </div>

          <div>
            <h3 className="font-[family-name:var(--font-display)] text-2xl font-extrabold text-[var(--ink)]">
              {pass.fullName}
            </h3>
            <p className="text-sm font-semibold text-[var(--muted)]">{pass.collegeName}</p>
            {pass.department || pass.yearOfStudy ? (
              <p className="mt-0.5 text-xs text-[var(--muted)]">
                {[pass.department, pass.yearOfStudy].filter(Boolean).join(" · ")}
              </p>
            ) : null}
          </div>

          <div>
            <p className="font-[family-name:var(--font-mono)] text-xs font-bold text-[var(--muted)] uppercase">
              Registered Competitions ({pass.registeredEvents.length})
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {pass.registeredEvents.map((evName) => (
                <Badge key={evName} tone="paper">
                  {evName}
                </Badge>
              ))}
            </div>
          </div>
        </div>

        <div className="flex flex-col items-center justify-center rounded-[var(--radius-md)] border border-[var(--ink)]/15 bg-white p-4 text-center md:col-span-4">
          {qrDataUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={qrDataUrl}
              alt={`Verification QR code for ${pass.participantCode}`}
              width={180}
              height={180}
              className="h-44 w-44 object-contain"
            />
          ) : (
            <div className="flex h-44 w-44 items-center justify-center text-xs text-[var(--muted)]">
              Generating QR…
            </div>
          )}
          <span className="mt-2 font-[family-name:var(--font-mono)] text-xs font-bold text-[var(--ink)]">
            {pass.passCode}
          </span>
        </div>
      </div>

      {/* Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--ink)]/12 bg-[var(--paper)] px-6 py-4">
        <p className="text-xs text-[var(--muted)]">
          Carry your valid College ID card along with this QR pass at {siteConfig.venue}.
        </p>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={exporting !== null}
            onClick={handleDownloadPng}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-[var(--radius-pill)] bg-[var(--ink)] px-4 py-1.5 text-xs font-bold text-[var(--ivory)] hover:opacity-95 disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{exporting === "png" ? "Saving…" : "Download PNG"}</span>
          </button>
          <button
            type="button"
            disabled={exporting !== null}
            onClick={handleDownloadPdf}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-[var(--radius-pill)] bg-[var(--blue)] px-4 py-1.5 text-xs font-bold text-[var(--ivory)] hover:opacity-95 disabled:opacity-50"
          >
            <FileDown className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{exporting === "pdf" ? "Generating…" : "Download PDF"}</span>
          </button>
          <button
            type="button"
            onClick={handleShare}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-[var(--radius-pill)] border border-[var(--ink)]/20 bg-[var(--ivory)] px-4 py-1.5 text-xs font-bold text-[var(--ink)] hover:bg-[var(--ink)] hover:text-[var(--ivory)]"
          >
            <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Share</span>
          </button>
        </div>
      </div>
    </Card>
  );
}
