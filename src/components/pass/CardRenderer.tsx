"use client";

import { useEffect, useRef, useState } from "react";
import { Download, FileText, Printer, RotateCw, ShieldCheck, User } from "lucide-react";
import { siteConfig } from "@/config/site";
import {
  exportA4PrintSheetPdf,
  exportDualSideCardPng,
  exportTwoPageCardPdf,
  urlToDataUrl,
} from "@/lib/pass-export";

export interface ParticipantCardData {
  tracesId: string;
  legacyId?: string | null;
  fullName: string;
  collegeName: string;
  department?: string | null;
  yearOfStudy?: string | null;
  registerNumber?: string | null;
  photoUrl?: string | null;
  qrVerifyUrl: string;
  events: string[];
  registrationStatus: string;
  isActive?: boolean;
}

function fitNameFontPx(name: string): number {
  if (name.length > 34) return 22;
  if (name.length > 24) return 25;
  if (name.length > 18) return 28;
  return 31;
}

function fitCollegeFontPx(college: string): number {
  if (college.length > 56) return 14;
  if (college.length > 38) return 15.5;
  return 17;
}

function formatStatusLabel(status: string, isActive?: boolean): { label: string; bg: string; color: string; border: string } {
  if (isActive === false) {
    return { label: "INACTIVE", bg: "rgba(200, 16, 46, 0.24)", color: "#FFD6DC", border: "rgba(232, 90, 107, 0.6)" };
  }
  const norm = status.toLowerCase();
  if (norm === "paid" || norm === "verified") {
    return { label: norm === "verified" ? "VERIFIED" : "CONFIRMED", bg: "rgba(18, 153, 142, 0.25)", color: "#BDF5EE", border: "rgba(79, 182, 176, 0.55)" };
  }
  return { label: status.toUpperCase(), bg: "rgba(244, 184, 30, 0.22)", color: "#FFE8A8", border: "rgba(244, 184, 30, 0.55)" };
}

const GRAIN_SVG_URI =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='120' height='120' filter='url(%23n)' opacity='0.06'/%3E%3C/svg%3E\")";

function CardFaceShell({ children }: { children: React.ReactNode }) {
  return (
    <div
      style={{
        width: 540,
        height: 856,
        borderRadius: 24,
        background:
          "radial-gradient(circle at 84% 14%, rgba(200, 16, 46, 0.26), transparent 46%), radial-gradient(circle at 14% 88%, rgba(75, 29, 107, 0.34), transparent 52%), linear-gradient(160deg, #05070D 0%, #0A1022 62%, #130816 100%)",
        color: "#F6F3EC",
        position: "relative",
        overflow: "hidden",
        boxSizing: "border-box",
        border: "2px solid rgba(200, 16, 46, 0.42)",
        boxShadow: "0 20px 55px -16px rgba(0, 0, 0, 0.8), 0 0 38px -12px rgba(200, 16, 46, 0.35)",
        fontFamily: "var(--font-jakarta), system-ui, sans-serif",
      }}
    >
      {/* Fine grain texture overlay */}
      <div
        aria-hidden="true"
        style={{
          position: "absolute",
          inset: 0,
          backgroundImage: GRAIN_SVG_URI,
          pointerEvents: "none",
          zIndex: 1,
        }}
      />
      {/* Chamfered inner frame */}
      <svg
        aria-hidden="true"
        viewBox="0 0 540 856"
        style={{ position: "absolute", inset: 0, width: 540, height: 856, pointerEvents: "none", zIndex: 2 }}
      >
        <polygon
          points="32,14 508,14 526,32 526,824 508,842 32,842 14,824 14,32"
          fill="none"
          stroke="rgba(255,255,255,0.14)"
          strokeWidth="1.5"
        />
        <polyline points="14,62 14,32 32,14 64,14" fill="none" stroke="#C8102E" strokeWidth="3.5" />
        <polyline points="476,14 508,14 526,32 526,62" fill="none" stroke="#C8102E" strokeWidth="3.5" />
        <polyline points="14,794 14,824 32,842 64,842" fill="none" stroke="#C8102E" strokeWidth="3.5" />
        <polyline points="476,842 508,842 526,824 526,794" fill="none" stroke="#C8102E" strokeWidth="3.5" />
      </svg>
      <div style={{ position: "relative", zIndex: 3, height: "100%", display: "flex", flexDirection: "column" }}>
        {children}
      </div>
    </div>
  );
}

function CardFrontFace({
  card,
  logoSrc,
  tceLogoSrc,
  photoSrc,
  qrSrc,
}: {
  card: ParticipantCardData;
  logoSrc: string;
  tceLogoSrc: string;
  photoSrc: string | null;
  qrSrc: string;
}) {
  const nameSize = fitNameFontPx(card.fullName);
  const collegeSize = fitCollegeFontPx(card.collegeName);

  return (
    <CardFaceShell>
      {/* Top Crimson Accent Stripe */}
      <div
        style={{
          height: 8,
          width: "100%",
          background: "linear-gradient(90deg, #C8102E 0%, #4B1D6B 55%, #F5B642 100%)",
          flexShrink: 0,
        }}
      />

      <div style={{ padding: "26px 32px 24px", display: "flex", flexDirection: "column", height: "100%", boxSizing: "border-box" }}>
        {/* Header: TRACES’27 Logo + TCE Branding */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <div style={{ background: "#FFFFFF", borderRadius: 8, padding: "4px 6px", display: "inline-flex", alignItems: "center" }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={tceLogoSrc}
                alt="TCE logo"
                style={{ width: 78, height: 26, objectFit: "contain", display: "block" }}
              />
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={logoSrc}
              alt="TRACES’27 logo"
              style={{ width: 96, height: 34, objectFit: "contain", display: "block" }}
            />
          </div>
          <div style={{ textAlign: "right" }}>
            <div
              style={{
                fontFamily: "var(--font-brand-italic), Georgia, serif",
                fontStyle: "italic",
                fontSize: 13,
                fontWeight: 800,
                color: "#F5B642",
              }}
            >
              TRACES’27
            </div>
            <div style={{ fontSize: 10.5, color: "#C5CBE3", fontWeight: 600, marginTop: 1 }}>
              TRACES Cultural
            </div>
          </div>
        </div>

        {/* Center Identity Band: Photo (3:4) + Name + College + ID */}
        <div
          style={{
            marginTop: 24,
            display: "grid",
            gridTemplateColumns: "156px 1fr",
            gap: 20,
            alignItems: "center",
          }}
        >
          {/* 3:4 Portrait Photo */}
          <div
            style={{
              width: 156,
              height: 208,
              borderRadius: 14,
              overflow: "hidden",
              border: "2px solid rgba(200, 16, 46, 0.72)",
              background: "linear-gradient(180deg, rgba(16, 22, 46, 0.9), rgba(10, 14, 28, 0.95))",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              boxShadow: "0 10px 26px -10px rgba(200, 16, 46, 0.45)",
            }}
          >
            {photoSrc ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={photoSrc}
                alt={card.fullName}
                style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
              />
            ) : (
              <div style={{ textAlign: "center", padding: 12, color: "#9EA7C6" }}>
                <User style={{ width: 42, height: 42, margin: "0 auto 8px", opacity: 0.7 }} />
                <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase" }}>
                  Photo pending
                </div>
              </div>
            )}
          </div>

          <div style={{ minWidth: 0 }}>
            <div
              style={{
                display: "inline-block",
                padding: "5px 12px",
                borderRadius: 999,
                background: "rgba(200, 16, 46, 0.22)",
                border: "1px solid rgba(200, 16, 46, 0.65)",
                fontFamily: "var(--font-jetbrains), monospace",
                fontSize: 18,
                fontWeight: 800,
                letterSpacing: "0.06em",
                color: "#FFFFFF",
              }}
            >
              {card.tracesId}
            </div>

            <h2
              style={{
                marginTop: 12,
                marginBottom: 0,
                fontFamily: "var(--font-bricolage), sans-serif",
                fontSize: nameSize,
                fontWeight: 800,
                lineHeight: 1.12,
                color: "#FFFFFF",
                wordBreak: "break-word",
              }}
            >
              {card.fullName}
            </h2>

            <p
              style={{
                marginTop: 8,
                marginBottom: 0,
                fontSize: collegeSize,
                lineHeight: 1.28,
                fontWeight: 600,
                color: "#D9DFF2",
                wordBreak: "break-word",
              }}
            >
              {card.collegeName}
            </p>

            {card.department ? (
              <p
                style={{
                  marginTop: 6,
                  marginBottom: 0,
                  fontSize: 13.5,
                  fontWeight: 600,
                  color: "#F5B642",
                  wordBreak: "break-word",
                }}
              >
                {card.department}
              </p>
            ) : null}
          </div>
        </div>

        {/* QR Verification Block (>= 24mm proportional = 244px on 540px card, M error correction, >=4 module quiet zone) */}
        <div
          style={{
            marginTop: "auto",
            marginBottom: 18,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
          }}
        >
          <div
            style={{
              background: "#FFFFFF",
              padding: 12,
              borderRadius: 16,
              border: "3px solid #C8102E",
              boxShadow: "0 14px 36px -10px rgba(0, 0, 0, 0.75)",
            }}
          >
            {qrSrc ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={qrSrc}
                alt={`Verification QR code for ${card.tracesId}`}
                style={{ width: 244, height: 244, display: "block" }}
              />
            ) : (
              <div
                style={{
                  width: 244,
                  height: 244,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: "#0A1022",
                  fontSize: 12,
                  fontWeight: 700,
                }}
              >
                Preparing QR...
              </div>
            )}
          </div>
          <div
            style={{
              marginTop: 10,
              fontFamily: "var(--font-jetbrains), monospace",
              fontSize: 11.5,
              letterSpacing: "0.1em",
              color: "#B4BCD6",
              textTransform: "uppercase",
            }}
          >
            Staff Verification QR · Do Not Share Token
          </div>
        </div>

        {/* Footer Strip: Dates, Venue, Tagline */}
        <div
          style={{
            borderTop: "1px solid rgba(255,255,255,0.14)",
            paddingTop: 14,
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-end",
            gap: 12,
          }}
        >
          <div>
            <div style={{ fontSize: 14, fontWeight: 800, color: "#FFFFFF" }}>
              23–24 January 2027
            </div>
            <div style={{ fontSize: 11.5, color: "#C5CBE3", marginTop: 2 }}>
              Thiagarajar College of Engineering, Madurai
            </div>
          </div>
          <div
            style={{
              fontFamily: "var(--font-kaushan), cursive",
              fontSize: 14,
              color: "#F5B642",
              textAlign: "right",
            }}
          >
            {siteConfig.secondaryTagline}
          </div>
        </div>
      </div>
    </CardFaceShell>
  );
}

function CardBackFace({
  card,
  logoSrc,
  tceLogoSrc,
}: {
  card: ParticipantCardData;
  logoSrc: string;
  tceLogoSrc: string;
}) {
  const statusChip = formatStatusLabel(card.registrationStatus, card.isActive);
  const visibleEvents = card.events.slice(0, 6);
  const extraCount = Math.max(0, card.events.length - 6);

  return (
    <CardFaceShell>
      <div
        style={{
          height: 8,
          width: "100%",
          background: "linear-gradient(90deg, #4B1D6B 0%, #C8102E 55%, #F5B642 100%)",
          flexShrink: 0,
        }}
      />

      <div style={{ padding: "28px 32px 24px", display: "flex", flexDirection: "column", height: "100%", boxSizing: "border-box" }}>
        {/* Top Row */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <div style={{ background: "#FFFFFF", borderRadius: 8, padding: "4px 6px", display: "inline-flex", alignItems: "center" }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={tceLogoSrc}
                alt="TCE logo"
                style={{ width: 72, height: 24, objectFit: "contain", display: "block" }}
              />
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={logoSrc}
              alt="TRACES’27 logo"
              style={{ width: 92, height: 32, objectFit: "contain", display: "block" }}
            />
          </div>
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              padding: "5px 12px",
              borderRadius: 999,
              fontFamily: "var(--font-jetbrains), monospace",
              fontSize: 11.5,
              fontWeight: 800,
              background: statusChip.bg,
              color: statusChip.color,
              border: `1px solid ${statusChip.border}`,
              letterSpacing: "0.08em",
            }}
          >
            <ShieldCheck style={{ width: 14, height: 14 }} />
            {statusChip.label}
          </span>
        </div>

        {/* Participant Credentials */}
        <div
          style={{
            marginTop: 22,
            padding: "18px 20px",
            borderRadius: 16,
            background: "rgba(255, 255, 255, 0.04)",
            border: "1px solid rgba(255, 255, 255, 0.12)",
          }}
        >
          <div
            style={{
              fontFamily: "var(--font-jetbrains), monospace",
              fontSize: 12,
              fontWeight: 700,
              color: "#F5B642",
              letterSpacing: "0.1em",
            }}
          >
            {card.tracesId}
            {card.legacyId && card.legacyId !== card.tracesId ? ` · ${card.legacyId}` : ""}
          </div>
          <div
            style={{
              marginTop: 6,
              fontFamily: "var(--font-bricolage), sans-serif",
              fontSize: fitNameFontPx(card.fullName) - 2,
              fontWeight: 800,
              color: "#FFFFFF",
              lineHeight: 1.15,
              wordBreak: "break-word",
            }}
          >
            {card.fullName}
          </div>
          <div style={{ marginTop: 6, fontSize: 14.5, fontWeight: 600, color: "#D9DFF2", wordBreak: "break-word" }}>
            {card.collegeName}
          </div>
          {card.department ? (
            <div style={{ marginTop: 4, fontSize: 13, color: "#B4BCD6" }}>
              {card.department}
              {card.yearOfStudy ? ` · ${card.yearOfStudy}` : ""}
            </div>
          ) : null}
          {card.registerNumber ? (
            <div
              style={{
                marginTop: 8,
                fontFamily: "var(--font-jetbrains), monospace",
                fontSize: 12.5,
                fontWeight: 700,
                color: "#E8E3D9",
              }}
            >
              Reg. No: {card.registerNumber}
            </div>
          ) : null}
        </div>

        {/* Registered Events */}
        <div style={{ marginTop: 24, flex: 1 }}>
          <div
            style={{
              fontFamily: "var(--font-jetbrains), monospace",
              fontSize: 11.5,
              fontWeight: 700,
              letterSpacing: "0.12em",
              color: "#F5B642",
              textTransform: "uppercase",
              marginBottom: 12,
            }}
          >
            Registered Competitions ({card.events.length})
          </div>

          {visibleEvents.length === 0 ? (
            <div
              style={{
                padding: "16px 18px",
                borderRadius: 12,
                background: "rgba(255,255,255,0.03)",
                border: "1px dashed rgba(255,255,255,0.18)",
                color: "#B4BCD6",
                fontSize: 14,
              }}
            >
              No events yet
            </div>
          ) : (
            <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "flex", flexDirection: "column", gap: 9 }}>
              {visibleEvents.map((evName, idx) => (
                <li
                  key={`${evName}-${idx}`}
                  style={{
                    padding: "10px 14px",
                    borderRadius: 10,
                    background: "rgba(255, 255, 255, 0.05)",
                    borderLeft: "3px solid #C8102E",
                    fontSize: 14.5,
                    fontWeight: 600,
                    color: "#FFFFFF",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                  }}
                >
                  {evName}
                </li>
              ))}
            </ul>
          )}

          {extraCount > 0 ? (
            <div
              style={{
                marginTop: 10,
                fontFamily: "var(--font-jetbrains), monospace",
                fontSize: 13,
                fontWeight: 700,
                color: "#F5B642",
              }}
            >
              +{extraCount} more
            </div>
          ) : null}
        </div>

        {/* Bottom Motif & Instructions */}
        <div
          style={{
            borderTop: "1px solid rgba(255,255,255,0.14)",
            paddingTop: 14,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
          }}
        >
          <div style={{ fontSize: 11.5, color: "#C5CBE3", lineHeight: 1.4 }}>
            Carry your college ID card along with this pass.
            <br />
            {siteConfig.collegeShort} · {siteConfig.presentedBy} · TRACES Cultural · {siteConfig.dates.displayShort}
          </div>
          {/* Small geometric festival crest motif */}
          <svg aria-hidden="true" width="42" height="42" viewBox="0 0 42 42" style={{ flexShrink: 0 }}>
            <polygon points="21,2 40,21 21,40 2,21" fill="rgba(200,16,46,0.22)" stroke="#C8102E" strokeWidth="1.5" />
            <polygon points="21,8 34,21 21,34 8,21" fill="none" stroke="#F5B642" strokeWidth="1.2" />
            <circle cx="21" cy="21" r="4" fill="#F5B642" />
          </svg>
        </div>
      </div>
    </CardFaceShell>
  );
}

export function CardRenderer({
  card,
  showExportControls = true,
  className = "",
}: {
  card: ParticipantCardData;
  showExportControls?: boolean;
  className?: string;
}) {
  const [side, setSide] = useState<"front" | "back">("front");
  const [qrDataUrl, setQrDataUrl] = useState<string>("");
  const [resolvedLogoUrl, setResolvedLogoUrl] = useState<string>("/brand/traces-logo.png");
  const [resolvedTceLogoUrl, setResolvedTceLogoUrl] = useState<string>(siteConfig.logos.tce);
  const [resolvedPhotoUrl, setResolvedPhotoUrl] = useState<string | null>(card.photoUrl ?? null);
  const [exporting, setExporting] = useState<"png" | "pdf" | "a4" | null>(null);
  const [scale, setScale] = useState<number>(0.64);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const frontExportRef = useRef<HTMLDivElement | null>(null);
  const backExportRef = useRef<HTMLDivElement | null>(null);
  const combinedExportRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let active = true;
    import("qrcode")
      .then((QR) =>
        QR.default.toDataURL(card.qrVerifyUrl, {
          errorCorrectionLevel: "M",
          margin: 4,
          width: 488,
          color: { dark: "#05070D", light: "#FFFFFF" },
        })
      )
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [card.qrVerifyUrl]);

  useEffect(() => {
    let active = true;
    urlToDataUrl("/brand/traces-logo.png")
      .then((data) => {
        if (active && data) setResolvedLogoUrl(data);
      })
      .catch(() => {});
    urlToDataUrl(siteConfig.logos.tce)
      .then((data) => {
        if (active && data) setResolvedTceLogoUrl(data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    if (!card.photoUrl) {
      setResolvedPhotoUrl(null);
      return;
    }
    if (card.photoUrl.startsWith("data:")) {
      setResolvedPhotoUrl(card.photoUrl);
      return;
    }
    urlToDataUrl(card.photoUrl)
      .then((data) => {
        if (active) setResolvedPhotoUrl(data ?? card.photoUrl ?? null);
      })
      .catch(() => {
        if (active) setResolvedPhotoUrl(card.photoUrl ?? null);
      });
    return () => {
      active = false;
    };
  }, [card.photoUrl]);

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const updateScale = () => {
      const avail = el.clientWidth;
      if (avail > 0) {
        setScale(Math.min(0.7, Math.max(0.46, avail / 540)));
      }
    };
    updateScale();
    const ro = new ResizeObserver(updateScale);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const ensureInlineAssets = async () => {
    if (card.photoUrl && !resolvedPhotoUrl?.startsWith("data:")) {
      const inlinePhoto = await urlToDataUrl(card.photoUrl).catch(() => null);
      if (inlinePhoto) setResolvedPhotoUrl(inlinePhoto);
    }
    if (!resolvedLogoUrl.startsWith("data:")) {
      const inlineLogo = await urlToDataUrl("/brand/traces-logo.png").catch(() => null);
      if (inlineLogo) setResolvedLogoUrl(inlineLogo);
    }
    if (!resolvedTceLogoUrl.startsWith("data:")) {
      const inlineTce = await urlToDataUrl(siteConfig.logos.tce).catch(() => null);
      if (inlineTce) setResolvedTceLogoUrl(inlineTce);
    }
  };

  const handleDownloadPng = async () => {
    if (!combinedExportRef.current) return;
    setExporting("png");
    try {
      await ensureInlineAssets();
      await exportDualSideCardPng({
        combinedNode: combinedExportRef.current,
        filename: `${card.tracesId}-digital-id.png`,
      });
    } finally {
      setExporting(null);
    }
  };

  const handleDownloadPdf = async () => {
    if (!frontExportRef.current || !backExportRef.current) return;
    setExporting("pdf");
    try {
      await ensureInlineAssets();
      await exportTwoPageCardPdf({
        frontNode: frontExportRef.current,
        backNode: backExportRef.current,
        filename: `${card.tracesId}-digital-id.pdf`,
      });
    } finally {
      setExporting(null);
    }
  };

  const handleDownloadA4 = async () => {
    if (!frontExportRef.current || !backExportRef.current) return;
    setExporting("a4");
    try {
      await ensureInlineAssets();
      await exportA4PrintSheetPdf({
        frontNode: frontExportRef.current,
        backNode: backExportRef.current,
        filename: `${card.tracesId}-a4-print-sheet.pdf`,
        label: card.tracesId,
      });
    } finally {
      setExporting(null);
    }
  };

  const scaledW = Math.round(540 * scale);
  const scaledH = Math.round(856 * scale);

  return (
    <div className={`space-y-4 ${className}`} data-testid="traces-card-renderer">
      {/* Screen preview container (responsive 54:85.6 portrait) */}
      <div className="flex flex-col items-center gap-3 print:hidden">
        <div
          ref={stageRef}
          className="w-full max-w-[378px]"
          style={{ perspective: "1400px" }}
        >
          <div
            style={{
              width: scaledW,
              height: scaledH,
              margin: "0 auto",
              position: "relative",
            }}
          >
            <div
              className="motion-reduce:transition-none"
              style={{
                width: 540,
                height: 856,
                transform: `scale(${scale}) ${side === "back" ? "rotateY(180deg)" : "rotateY(0deg)"}`,
                transformOrigin: "top left",
                transformStyle: "preserve-3d",
                transition: "transform 480ms cubic-bezier(0.22, 1, 0.36, 1)",
                position: "relative",
              }}
            >
              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  backfaceVisibility: "hidden",
                }}
              >
                <CardFrontFace
                  card={card}
                  logoSrc={resolvedLogoUrl}
                  tceLogoSrc={resolvedTceLogoUrl}
                  photoSrc={resolvedPhotoUrl}
                  qrSrc={qrDataUrl}
                />
              </div>
              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  backfaceVisibility: "hidden",
                  transform: "rotateY(180deg)",
                }}
              >
                <CardBackFace card={card} logoSrc={resolvedLogoUrl} tceLogoSrc={resolvedTceLogoUrl} />
              </div>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setSide((prev) => (prev === "front" ? "back" : "front"))}
          className="inline-flex min-h-10 items-center gap-2 rounded-[var(--radius-pill)] border border-[var(--border-strong)]/35 bg-[var(--raised)] px-4 py-1.5 text-xs font-bold text-[var(--cream)] hover:border-[var(--gold)]"
        >
          <RotateCw className="h-3.5 w-3.5 text-[var(--gold)]" aria-hidden="true" />
          <span>{side === "front" ? "Flip to Back" : "Flip to Front"}</span>
        </button>

        {showExportControls ? (
          <div className="flex flex-wrap justify-center gap-2.5 pt-1">
            <button
              type="button"
              disabled={exporting !== null}
              onClick={handleDownloadPng}
              className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius-pill)] bg-[var(--gold)] px-4 py-2 text-xs font-extrabold text-[var(--night)] hover:opacity-95 disabled:opacity-50"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>{exporting === "png" ? "Rendering PNG..." : "Download PNG (3x)"}</span>
            </button>
            <button
              type="button"
              disabled={exporting !== null}
              onClick={handleDownloadPdf}
              className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius-pill)] bg-[var(--maroon-bright)] px-4 py-2 text-xs font-bold text-[var(--cream)] hover:opacity-95 disabled:opacity-50"
            >
              <FileText className="h-4 w-4" aria-hidden="true" />
              <span>{exporting === "pdf" ? "Rendering PDF..." : "Download PDF (54×85.6mm)"}</span>
            </button>
            <button
              type="button"
              disabled={exporting !== null}
              onClick={handleDownloadA4}
              className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius-pill)] border border-[var(--border-strong)]/40 bg-[var(--surface)] px-4 py-2 text-xs font-bold text-[var(--cream)] hover:border-[var(--gold)] disabled:opacity-50"
            >
              <Printer className="h-4 w-4 text-[var(--gold)]" aria-hidden="true" />
              <span>{exporting === "a4" ? "Generating A4..." : "A4 Print Sheet (Crop Marks)"}</span>
            </button>
          </div>
        ) : null}
      </div>

      {/* Offscreen crisp 540x856px capture nodes for html-to-image + jsPDF */}
      <div
        aria-hidden="true"
        style={{
          position: "fixed",
          left: -12000,
          top: 0,
          pointerEvents: "none",
          opacity: 1,
        }}
      >
        <div ref={frontExportRef} style={{ width: 540, height: 856 }}>
          <CardFrontFace
            card={card}
            logoSrc={resolvedLogoUrl}
            tceLogoSrc={resolvedTceLogoUrl}
            photoSrc={resolvedPhotoUrl}
            qrSrc={qrDataUrl}
          />
        </div>
        <div ref={backExportRef} style={{ width: 540, height: 856 }}>
          <CardBackFace card={card} logoSrc={resolvedLogoUrl} tceLogoSrc={resolvedTceLogoUrl} />
        </div>
        <div
          ref={combinedExportRef}
          style={{
            width: 1112,
            height: 856,
            display: "flex",
            gap: 32,
            background: "#05070D",
          }}
        >
          <CardFrontFace
            card={card}
            logoSrc={resolvedLogoUrl}
            tceLogoSrc={resolvedTceLogoUrl}
            photoSrc={resolvedPhotoUrl}
            qrSrc={qrDataUrl}
          />
          <CardBackFace card={card} logoSrc={resolvedLogoUrl} tceLogoSrc={resolvedTceLogoUrl} />
        </div>
      </div>

      {/* Native browser print layout (side-by-side 54x85.6mm cards) */}
      <div className="hidden print:flex print:items-start print:justify-center print:gap-6 print:p-6">
        <div style={{ width: "54mm", height: "85.6mm", overflow: "hidden" }}>
          <div style={{ transform: "scale(0.378)", transformOrigin: "top left", width: 540, height: 856 }}>
            <CardFrontFace
              card={card}
              logoSrc={resolvedLogoUrl}
              tceLogoSrc={resolvedTceLogoUrl}
              photoSrc={resolvedPhotoUrl}
              qrSrc={qrDataUrl}
            />
          </div>
        </div>
        <div style={{ width: "54mm", height: "85.6mm", overflow: "hidden" }}>
          <div style={{ transform: "scale(0.378)", transformOrigin: "top left", width: 540, height: 856 }}>
            <CardBackFace card={card} logoSrc={resolvedLogoUrl} tceLogoSrc={resolvedTceLogoUrl} />
          </div>
        </div>
      </div>
    </div>
  );
}
