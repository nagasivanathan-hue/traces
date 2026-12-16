"use client";

import { useEffect, useState } from "react";
import { ShieldCheck } from "lucide-react";
import { BrandWordmark, TceLogo, TracesWordmark } from "@/components/graphics";
import { Badge, Card } from "@/components/ui";
import { BRAND } from "@/config/brand";
import { siteConfig } from "@/config/site";
import { DESIGN_PALETTE } from "@/lib/contrast";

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

/**
 * View-only Digital Pass card for authenticated participants (L4: participants receive zero file downloads).
 */
export function DigitalPassCard({ pass }: { pass: DigitalPassData }) {
  const [qrDataUrl, setQrDataUrl] = useState<string>("");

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
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [pass.signedToken]);

  return (
    <Card
      accentVar="var(--blue)"
      className="ivory-surface overflow-hidden border-2 border-[var(--ink)]/20 bg-[var(--ivory)] p-0 text-[var(--ink)]"
    >
      <div className="border-b border-[var(--ink)]/12 bg-[var(--paper)] px-6 py-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <TceLogo size="sm" />
            <div className="w-28">
              <TracesWordmark textured={false} label={BRAND.name} />
            </div>
            <div>
              <p className="font-[family-name:var(--font-mono)] text-xs font-bold tracking-widest text-[var(--blue)] uppercase">
                Official Participant Pass · <BrandWordmark size="sm" tone="ink" />
              </p>
              <p className="text-xs text-[var(--muted)]">
                {siteConfig.collegeShort} · {siteConfig.presentedBy} · {BRAND.org}
              </p>
            </div>
          </div>
          <Badge tone="gold">{siteConfig.dates.displayShort}</Badge>
        </div>
      </div>

      <div className="grid gap-6 bg-[var(--ivory)] p-6 md:grid-cols-12 md:items-center">
        <div className="space-y-4 md:col-span-8">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-[family-name:var(--font-mono)] text-2xl font-extrabold tracking-wide text-[var(--magenta-deep)]">
              {pass.participantCode}
            </span>
            <Badge tone={pass.status === "verified" || pass.status === "paid" ? "teal" : "blue"}>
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
              {BRAND.name} QR Pass
            </div>
          )}
          <span className="mt-2 font-[family-name:var(--font-mono)] text-xs font-bold text-[var(--ink)]">
            {pass.passCode}
          </span>
        </div>
      </div>

      <div className="border-t border-[var(--ink)]/12 bg-[var(--paper)] px-6 py-4">
        <p className="text-xs text-[var(--muted)]">
          Carry your valid College ID card along with this view-only verification pass at{" "}
          {siteConfig.venue}.
        </p>
      </div>
    </Card>
  );
}
