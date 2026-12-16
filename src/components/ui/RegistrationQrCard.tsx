"use client";

import { useEffect, useState } from "react";
import { Download, ExternalLink } from "lucide-react";
import QRCode from "qrcode";
import { BRAND } from "@/config/brand";
import { QR_REGISTRATION_URL } from "@/config/site";
import { cn } from "@/lib/cn";

export interface RegistrationQrCardProps {
  value?: string;
  caption?: string;
  className?: string;
  compact?: boolean;
}

export function RegistrationQrCard({
  value = QR_REGISTRATION_URL,
  caption = "SCAN TO REGISTER",
  className,
  compact = false,
}: RegistrationQrCardProps) {
  const [svgMarkup, setSvgMarkup] = useState<string>("");
  const [downloadingPng, setDownloadingPng] = useState(false);

  useEffect(() => {
    let cancelled = false;
    QRCode.toString(value, {
      type: "svg",
      errorCorrectionLevel: "M",
      margin: 4,
      color: {
        dark: "#000000",
        light: "#FFFFFF",
      },
    })
      .then((svg) => {
        if (!cancelled) setSvgMarkup(svg);
      })
      .catch(() => {
        if (!cancelled) setSvgMarkup("");
      });
    return () => {
      cancelled = true;
    };
  }, [value]);

  const handleDownloadSvg = async () => {
    const svg =
      svgMarkup ||
      (await QRCode.toString(value, {
        type: "svg",
        errorCorrectionLevel: "M",
        margin: 4,
        color: { dark: "#000000", light: "#FFFFFF" },
      }));
    const blob = new Blob([svg], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "traces27-registration-qr.svg";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleDownloadPng = async () => {
    setDownloadingPng(true);
    try {
      const dataUrl = await QRCode.toDataURL(value, {
        errorCorrectionLevel: "M",
        margin: 4,
        width: 1024,
        color: {
          dark: "#000000",
          light: "#FFFFFF",
        },
      });
      const link = document.createElement("a");
      link.href = dataUrl;
      link.download = "traces27-registration-qr-1024.png";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } finally {
      setDownloadingPng(false);
    }
  };

  return (
    <div
      data-testid="registration-qr-card"
      data-qr-target={value}
      className={cn(
        "dark-surface inline-flex min-w-0 max-w-full flex-col items-center gap-3 rounded-[var(--radius-lg)] border border-[var(--gold)]/45 bg-[var(--surface)] p-4 text-center text-[var(--ivory)] shadow-[var(--shadow-2)] sm:p-5",
        className
      )}
    >
      <p className="font-[family-name:var(--font-display)] text-sm font-extrabold tracking-wider text-[var(--gold)] uppercase">
        {caption}
      </p>

      <div
        role="img"
        aria-label={`QR code to register for ${BRAND.name}`}
        className={cn(
          "flex items-center justify-center rounded-[var(--radius-md)] border border-[var(--ink)]/15 bg-white p-2.5",
          compact ? "h-36 w-36" : "h-48 w-48"
        )}
      >
        {svgMarkup ? (
          <div
            className="h-full w-full [&>svg]:block [&>svg]:h-full [&>svg]:w-full"
            dangerouslySetInnerHTML={{ __html: svgMarkup }}
          />
        ) : (
          <span className="text-xs font-bold text-[var(--ink)]">Preparing QR…</span>
        )}
      </div>

      <a
        href={value}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex min-h-11 items-center gap-1.5 rounded-[var(--radius-pill)] border border-[var(--ivory)]/45 px-4 py-2 text-xs font-bold text-[var(--ivory)] transition-colors hover:border-[var(--gold)] hover:bg-[var(--raised)] hover:text-[var(--gold)]"
      >
        <span>{value.replace(/^https?:\/\//, "")}</span>
        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
      </a>

      {!compact ? (
        <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
          <button
            type="button"
            onClick={() => void handleDownloadPng()}
            disabled={downloadingPng}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-[var(--radius-pill)] border border-[var(--border-strong)]/40 bg-[var(--night-deep)] px-3 py-1.5 text-[11px] font-bold text-[var(--ivory)] hover:border-[var(--gold)] hover:text-[var(--gold)] disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{downloadingPng ? "Preparing..." : "PNG (1024px)"}</span>
          </button>
          <button
            type="button"
            onClick={() => void handleDownloadSvg()}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-[var(--radius-pill)] border border-[var(--border-strong)]/40 bg-[var(--night-deep)] px-3 py-1.5 text-[11px] font-bold text-[var(--ivory)] hover:border-[var(--gold)] hover:text-[var(--gold)]"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>SVG</span>
          </button>
        </div>
      ) : null}
    </div>
  );
}
