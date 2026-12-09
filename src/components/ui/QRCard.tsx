"use client";

import { useEffect, useState } from "react";
import { ExternalLink } from "lucide-react";
import { cn } from "@/lib/cn";
import { DESIGN_PALETTE } from "@/lib/contrast";

export interface QRCardProps {
  value: string;
  caption: string;
  ctaLabel?: string;
  size?: number;
  initialDataUrl?: string;
  className?: string;
}

export function QRCard({
  value,
  caption,
  ctaLabel,
  size = 180,
  initialDataUrl,
  className,
}: QRCardProps) {
  const [dataUrl, setDataUrl] = useState<string | null>(initialDataUrl ?? null);

  useEffect(() => {
    if (initialDataUrl) return;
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

  return (
    <div
      className={cn(
        "inline-flex min-w-0 max-w-full flex-col items-center gap-3 rounded-[var(--radius-lg)] border border-[var(--ink)]/12 bg-[var(--ivory)] p-4 text-center shadow-[var(--shadow-1)] sm:p-5",
        className
      )}
    >
      <p className="font-[family-name:var(--font-display)] text-sm font-extrabold tracking-wider text-[var(--magenta-deep)] uppercase">
        {caption}
      </p>
      <div className="flex items-center justify-center rounded-[var(--radius-md)] border border-[var(--ink)]/10 bg-white p-3">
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
          <div
            style={{ width: size, height: size }}
            className="flex items-center justify-center bg-[var(--paper)] text-xs text-[var(--muted)]"
          >
            Generating QR…
          </div>
        )}
      </div>
      {ctaLabel ? (
        <a
          href={value}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-11 items-center gap-1.5 rounded-[var(--radius-pill)] border border-[var(--ink)]/20 px-4 py-2 text-sm font-semibold text-[var(--ink)] transition-colors hover:bg-[var(--ink)] hover:text-[var(--ivory)]"
        >
          <span>{ctaLabel}</span>
          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
        </a>
      ) : null}
    </div>
  );
}
