import { ImageResponse } from "next/og";
import { siteConfig } from "@/config/site";
import { NIGHT_PALETTE } from "@/lib/contrast";

export const OG_SIZE = { width: 1200, height: 630 };

const TOKEN_HEX: Record<string, string> = {
  magenta: NIGHT_PALETTE.magenta,
  orange: NIGHT_PALETTE.orange,
  blue: NIGHT_PALETTE.blue,
  teal: NIGHT_PALETTE.aqua,
  purple: NIGHT_PALETTE.violet,
};

const FESTIVAL_BAR_GRADIENT = `linear-gradient(90deg, ${NIGHT_PALETTE.blue} 0%, ${NIGHT_PALETTE.violet} 25%, ${NIGHT_PALETTE.magenta} 55%, ${NIGHT_PALETTE.orange} 80%, ${NIGHT_PALETTE.gold} 100%)`;

export interface OgCardOptions {
  badge?: string;
  title?: string;
  subtitle?: string;
  accentHex?: string;
}

export function createTracesOgImage(options: OgCardOptions = {}) {
  const accent = options.accentHex ?? NIGHT_PALETTE.magenta;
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
          backgroundColor: NIGHT_PALETTE.night,
          color: NIGHT_PALETTE.ivory,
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
                backgroundColor: NIGHT_PALETTE.surface,
                border: `1.5px solid ${NIGHT_PALETTE.borderStrong}`,
                color: NIGHT_PALETTE.ivory,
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
                backgroundColor: NIGHT_PALETTE.gold,
                color: NIGHT_PALETTE.night,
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
              <svg width="96" height="96" viewBox="0 0 128 128">
                <polygon points="64,8 118,116 10,116" fill={accent} />
                <g transform="translate(36, 36) scale(0.56)" fill={NIGHT_PALETTE.night}>
                  <path d="M19 63c-4.5-3.2-9.5-1.4-11.1 2.9-1.5 4 1.1 8.5 5.6 11.4 5.5 3.6 10.6 7.9 14.3 11.4 3.5 3.3 8.1 1.6 8.3-3.1.2-5.4-1.2-11.2-4.8-14.6-4.2-3.9-8.1-5.1-12.3-8z" />
                  <path d="M27.5 18.5c-3.8.6-6.2 4.3-5.3 8.7l6.4 31.2c.8 3.9 4.3 6.1 7.9 5.3 3.7-.8 5.8-4.4 5-8.5l-6.1-31.3c-.8-4.2-4.2-6-7.9-5.4z" />
                  <path d="M47 7c-3.9.2-6.8 3.5-6.6 7.9l1.8 36.2c.2 4.1 3.4 7 7.2 6.8 3.9-.2 6.6-3.4 6.4-7.6l-1.7-36.3c-.2-4.3-3.3-7.2-7.1-7z" />
                  <path d="M66.5 13c-3.8-.5-7.2 2.2-7.8 6.5l-4.2 33.4c-.5 3.9 2.1 7.3 5.8 7.8 3.8.5 7.2-2.2 7.7-6.3l4.3-33.5c.5-4.2-2.1-7.4-5.8-7.9z" />
                  <path d="M84.2 28.8c-3.5-1.1-7.2 1-8.4 4.9L68 59.3c-1.1 3.7.8 7.3 4.3 8.4 3.5 1.1 7.2-1.1 8.3-4.8l7.9-25.7c1.2-3.8-.8-7.4-4.3-8.4z" />
                  <path d="M31.2 61.5c-4.2 3.1-5.8 9.2-4.3 15.8 2.4 10.6 9.8 24.4 20.6 28.6 10.5 4.1 23.4-.3 29.8-10.7 5.6-9.1 7-21.1 3.2-29.8-3.6-8.2-13.2-11.2-23.4-11.1-9.8.1-19.6 2.6-25.9 7.2z" />
                </g>
              </svg>
              <div style={{ display: "flex", fontSize: 78, fontWeight: 900, letterSpacing: "-0.02em" }}>
                <span style={{ color: NIGHT_PALETTE.blue }}>T</span>
                <span style={{ color: NIGHT_PALETTE.magenta }}>R</span>
                <span style={{ color: NIGHT_PALETTE.magenta }}>A</span>
                <span style={{ color: NIGHT_PALETTE.blue }}>C</span>
                <span style={{ color: NIGHT_PALETTE.blue }}>E</span>
                <span style={{ color: NIGHT_PALETTE.magenta }}>S</span>
                <span style={{ color: NIGHT_PALETTE.ivory, marginLeft: 18 }}>2027</span>
              </div>
            </div>

            <div
              style={{
                display: "flex",
                fontSize: 44,
                fontWeight: 800,
                color: NIGHT_PALETTE.ivory,
                lineHeight: 1.12,
              }}
            >
              {title}
            </div>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                backgroundColor: NIGHT_PALETTE.gold,
                color: NIGHT_PALETTE.night,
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
              borderTop: `1.5px solid rgba(251, 249, 244, 0.14)`,
              paddingTop: "20px",
              fontSize: 24,
              fontWeight: 700,
            }}
          >
            <div style={{ display: "flex", color: NIGHT_PALETTE.aqua }}>
              {siteConfig.dates.display} · {siteConfig.college}
            </div>
            <div
              style={{
                display: "flex",
                backgroundColor: NIGHT_PALETTE.raised,
                border: `1.5px solid ${NIGHT_PALETTE.red}`,
                color: NIGHT_PALETTE.ivory,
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

        {/* 8px --gradient-festival bottom bar */}
        <div
          style={{
            width: "100%",
            height: 8,
            backgroundImage: FESTIVAL_BAR_GRADIENT,
          }}
        />
      </div>
    ),
    { ...OG_SIZE }
  );
}

export function getCategoryHex(colorToken?: string): string {
  return (colorToken && TOKEN_HEX[colorToken]) || NIGHT_PALETTE.magenta;
}
