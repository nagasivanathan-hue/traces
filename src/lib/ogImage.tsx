import { ImageResponse } from "next/og";
import { siteConfig } from "@/config/site";
import { LION_PALETTE } from "@/lib/contrast";

export const OG_SIZE = { width: 1200, height: 630 };

const TOKEN_HEX: Record<string, string> = {
  magenta: LION_PALETTE.rose,
  orange: LION_PALETTE.amber,
  blue: LION_PALETTE.leaf,
  teal: LION_PALETTE.teal,
  purple: LION_PALETTE.orchid,
};

const EMBER_BAR_GRADIENT = `linear-gradient(135deg, ${LION_PALETTE.maroonBright} 0%, ${LION_PALETTE.amber} 55%, ${LION_PALETTE.gold} 100%)`;

export interface OgCardOptions {
  badge?: string;
  title?: string;
  subtitle?: string;
  accentHex?: string;
}

export function createTracesOgImage(options: OgCardOptions = {}) {
  const accent = options.accentHex ?? LION_PALETTE.amber;
  const badge = options.badge ?? `${siteConfig.presentedBy} · ${siteConfig.venue}`;
  const title = options.title ?? siteConfig.descriptor;
  const subtitle = options.subtitle ?? siteConfig.tagline;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: LION_PALETTE.night,
          color: LION_PALETTE.cream,
          borderTop: `10px solid ${accent}`,
          fontFamily: "sans-serif",
          position: "relative",
        }}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            flex: 1,
            padding: "52px 68px 44px",
          }}
        >
          {/* Top institutional row */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              width: "100%",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                backgroundColor: LION_PALETTE.surface,
                border: `1.5px solid ${LION_PALETTE.borderStrong}`,
                color: LION_PALETTE.cream,
                padding: "10px 22px",
                borderRadius: "999px",
                fontSize: 20,
                fontWeight: 700,
                letterSpacing: "0.06em",
              }}
            >
              {badge}
            </div>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                backgroundColor: LION_PALETTE.gold,
                color: LION_PALETTE.night,
                padding: "10px 22px",
                borderRadius: "12px",
                fontSize: 22,
                fontWeight: 800,
              }}
            >
              {siteConfig.prizePool} PRIZE POOL
            </div>
          </div>

          {/* Center Wordmark + Title */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "16px",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "24px",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  width: 96,
                  height: 96,
                  borderRadius: "20px",
                  backgroundColor: LION_PALETTE.maroon,
                  border: `2px solid ${LION_PALETTE.gold}`,
                }}
              >
                <svg width="64" height="64" viewBox="0 0 64 64">
                  <ellipse cx="32" cy="40" rx="14" ry="11" fill={LION_PALETTE.amber} />
                  <circle cx="17" cy="23" r="6" fill={LION_PALETTE.gold} />
                  <circle cx="27" cy="15" r="6" fill={LION_PALETTE.gold} />
                  <circle cx="38" cy="15" r="6" fill={LION_PALETTE.gold} />
                  <circle cx="48" cy="23" r="6" fill={LION_PALETTE.gold} />
                </svg>
              </div>
              <div style={{ display: "flex", fontSize: 78, fontWeight: 900, letterSpacing: "-0.02em" }}>
                <span style={{ color: LION_PALETTE.cream }}>TR</span>
                <span style={{ color: LION_PALETTE.gold }}>A</span>
                <span style={{ color: LION_PALETTE.cream }}>CES</span>
                <span style={{ color: LION_PALETTE.amber, marginLeft: 18 }}>2027</span>
              </div>
            </div>

            <div
              style={{
                display: "flex",
                fontSize: 44,
                fontWeight: 800,
                color: LION_PALETTE.cream,
                lineHeight: 1.12,
              }}
            >
              {title}
            </div>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                backgroundColor: LION_PALETTE.gold,
                color: LION_PALETTE.night,
                padding: "10px 24px",
                borderRadius: "10px",
                fontSize: 28,
                fontWeight: 700,
                alignSelf: "flex-start",
              }}
            >
              {subtitle}
            </div>
          </div>

          {/* Bottom metadata row */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              borderTop: "1.5px solid rgba(246, 231, 200, 0.14)",
              paddingTop: "20px",
              fontSize: 24,
              fontWeight: 700,
            }}
          >
            <div style={{ display: "flex", color: LION_PALETTE.amber }}>
              {siteConfig.dates.display} · {siteConfig.college}
            </div>
            <div
              style={{
                display: "flex",
                backgroundColor: LION_PALETTE.raised,
                border: `1.5px solid ${LION_PALETTE.rose}`,
                color: LION_PALETTE.cream,
                padding: "8px 20px",
                borderRadius: "8px",
                fontSize: 22,
                fontWeight: 800,
              }}
            >
              Deadline: {siteConfig.registrationDeadline.display}
            </div>
          </div>
        </div>

        {/* 8px Ember bottom bar */}
        <div
          style={{
            width: "100%",
            height: 8,
            backgroundImage: EMBER_BAR_GRADIENT,
          }}
        />
      </div>
    ),
    { ...OG_SIZE }
  );
}

export function getCategoryHex(colorToken?: string): string {
  return (colorToken && TOKEN_HEX[colorToken]) || LION_PALETTE.amber;
}
