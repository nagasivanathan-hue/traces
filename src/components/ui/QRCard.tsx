"use client";

import { useEffect, useState } from "react";
import { ExternalLink } from "lucide-react";
import { cn } from "@/lib/cn";
import { DESIGN_PALETTE } from "@/lib/contrast";

export interface QRCardProps {
  value: string | null;
  caption: string;
  ctaLabel?: string;
  emptyLabel?: string;
  size?: number;
  initialDataUrl?: string | null;
  className?: string;
}

export function QRCard({
  value,
  caption,
  ctaLabel,
  emptyLabel = "Releasing shortly — check back soon.",
  size = 180,
  initialDataUrl,
  className,
}: QRCardProps) {
  const [dataUrl, setDataUrl] = useState<string | null>(initialDataUrl ?? null);

  useEffect(() => {
    if (initialDataUrl || !value) return;
    let cancelled = false;
    import("qrcode")
      .then((mod) =>
        mod.default.toDataURL(value, {
          errorCorrectionLevel: "Q",
          margin: 1,
          width: size,
          color: {
            dark: DESIGN_PALETTE.ink,
            light: DESIGN_PALETTE.white,
          },
        })
      )
      .then((url) => {
        if (!cancelled) setDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setDataUrl(null);
      });

    return () => {
      cancelled = true;
    };
  }, [value, size, initialDataUrl]);

  if (!value) {
    return (
      <div
        className={cn(
          "inline-flex min-w-0 max-w-full flex-col items-center justify-center gap-3 rounded-[var(--radius-lg)] border border-dashed border-[var(--border-strong)]/50 bg-[var(--surface-card)] p-5 text-center shadow-[var(--shadow-1)]",
          className
        )}
      >
        <p className="font-[family-name:var(--font-display)] text-sm font-extrabold tracking-wider text-[var(--magenta-text)] uppercase">
          {caption}
        </p>
        <p className="max-w-[14rem] text-xs leading-relaxed text-[var(--soft)]">
          {emptyLabel}
        </p>
      </div>
    );
  }

  return (
    <div
      className={cn(
        "inline-flex min-w-0 max-w-full flex-col items-center gap-3 rounded-[var(--radius-lg)] border border-[var(--border-soft)] bg-[var(--surface-card)] p-4 text-center shadow-[var(--shadow-1)] sm:p-5",
        className
      )}
    >
      <p className="font-[family-name:var(--font-display)] text-sm font-extrabold tracking-wider text-[var(--magenta-text)] uppercase">
        {caption}
      </p>
      <div className="flex items-center justify-center rounded-[var(--radius-md)] border border-[var(--ink)]/15 bg-white p-3">
        {dataUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={dataUrl}
            alt={`QR code: ${caption}`}
            width={size}
            height={size}
            className="block h-auto w-full max-w-[180px]"
          />
        ) : (
          <a
            href={value}
            target="_blank"
            rel="noopener noreferrer"
            style={{ width: size, height: size }}
            className="flex items-center justify-center bg-white p-3 text-center text-xs font-bold text-[var(--maroon)] underline"
          >
            Open QR destination directly
          </a>
        )}
      </div>
      {ctaLabel ? (
        <a
          href={value}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-11 items-center gap-1.5 rounded-[var(--radius-pill)] border border-[var(--ivory)]/50 px-4 py-2 text-sm font-semibold text-[var(--ivory)] transition-colors hover:border-[var(--gold)] hover:bg-[var(--raised)] hover:text-[var(--gold)]"
        >
          <span>{ctaLabel}</span>
          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
        </a>
      ) : null}
    </div>
  );
}
