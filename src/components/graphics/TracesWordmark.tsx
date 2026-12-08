"use client";

import { useId } from "react";
import { cn } from "@/lib/cn";

export interface TracesWordmarkProps {
  variant?: "color" | "mono" | "reversed";
  className?: string;
  textured?: boolean;
  label?: string;
}

/**
 * Signature TRACES wordmark:
 * - T, C, E in --blue; R, A, S in --magenta
 * - A is a painted triangle containing the signature black handprint
 * - Static painted-brush texture via feTurbulence + feDisplacementMap
 */
export function TracesWordmark({
  variant = "color",
  className,
  textured = true,
  label = "TRACES",
}: TracesWordmarkProps) {
  const uid = useId().replace(/:/g, "");
  const filterId = `traces-paint-${uid}`;

  const primaryBlue =
    variant === "color"
      ? "var(--blue)"
      : variant === "mono"
        ? "var(--ink)"
        : "var(--ivory)";
  const primaryMagenta =
    variant === "color"
      ? "var(--magenta)"
      : variant === "mono"
        ? "var(--ink)"
        : "var(--ivory)";
  const handColor = variant === "reversed" ? "var(--ink)" : "#0B0F24";

  return (
    <svg
      viewBox="0 0 920 210"
      role="img"
      aria-label={label}
      className={cn("h-auto w-full select-none", className)}
    >
      {textured && (
        <defs>
          {/* Static painted texture (never animated, per design guidelines) */}
          <filter id={filterId} x="-4%" y="-6%" width="108%" height="112%">
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.045"
              numOctaves="2"
              seed="7"
              result="noise"
            />
            <feDisplacementMap
              in="SourceGraphic"
              in2="noise"
              scale="3.2"
              xChannelSelector="R"
              yChannelSelector="G"
            />
          </filter>
        </defs>
      )}

      <g filter={textured ? `url(#${filterId})` : undefined}>
        {/* T — Blue */}
        <path
          d="M16 26 H158 V62 H107 V186 H67 V62 H16 Z"
          fill={primaryBlue}
        />

        {/* R — Magenta */}
        <path
          d="M174 26 H258 C295 26 318 46 318 78 C318 102 303 119 281 126 L324 186 H276 L240 131 H215 V186 H174 Z M215 60 V99 H253 C269 99 278 91 278 79 C278 67 269 60 253 60 Z"
          fill={primaryMagenta}
        />

        {/* A — Magenta Triangle with nested HandPrint */}
        <path d="M424 18 L516 186 H332 Z" fill={primaryMagenta} />
        <g transform="translate(382, 74) scale(0.84)" style={{ color: handColor }}>
          <path
            d="M19 63c-4.5-3.2-9.5-1.4-11.1 2.9-1.5 4 1.1 8.5 5.6 11.4 5.5 3.6 10.6 7.9 14.3 11.4 3.5 3.3 8.1 1.6 8.3-3.1.2-5.4-1.2-11.2-4.8-14.6-4.2-3.9-8.1-5.1-12.3-8z"
            fill="currentColor"
          />
          <path
            d="M27.5 18.5c-3.8.6-6.2 4.3-5.3 8.7l6.4 31.2c.8 3.9 4.3 6.1 7.9 5.3 3.7-.8 5.8-4.4 5-8.5l-6.1-31.3c-.8-4.2-4.2-6-7.9-5.4z"
            fill="currentColor"
          />
          <path
            d="M47 7c-3.9.2-6.8 3.5-6.6 7.9l1.8 36.2c.2 4.1 3.4 7 7.2 6.8 3.9-.2 6.6-3.4 6.4-7.6l-1.7-36.3c-.2-4.3-3.3-7.2-7.1-7z"
            fill="currentColor"
          />
          <path
            d="M66.5 13c-3.8-.5-7.2 2.2-7.8 6.5l-4.2 33.4c-.5 3.9 2.1 7.3 5.8 7.8 3.8.5 7.2-2.2 7.7-6.3l4.3-33.5c.5-4.2-2.1-7.4-5.8-7.9z"
            fill="currentColor"
          />
          <path
            d="M84.2 28.8c-3.5-1.1-7.2 1-8.4 4.9L68 59.3c-1.1 3.7.8 7.3 4.3 8.4 3.5 1.1 7.2-1.1 8.3-4.8l7.9-25.7c1.2-3.8-.8-7.4-4.3-8.4z"
            fill="currentColor"
          />
          <path
            d="M31.2 61.5c-4.2 3.1-5.8 9.2-4.3 15.8 2.4 10.6 9.8 24.4 20.6 28.6 10.5 4.1 23.4-.3 29.8-10.7 5.6-9.1 7-21.1 3.2-29.8-3.6-8.2-13.2-11.2-23.4-11.1-9.8.1-19.6 2.6-25.9 7.2z"
            fill="currentColor"
          />
        </g>

        {/* C — Blue */}
        <path
          d="M622 65 C604 56 582 59 568 74 C554 89 554 123 568 138 C582 153 604 156 622 147 L637 179 C611 193 570 192 542 167 C513 141 513 71 542 45 C570 20 611 19 637 33 Z"
          fill={primaryBlue}
        />

        {/* E — Blue */}
        <path
          d="M652 26 H778 V60 H693 V88 H764 V121 H693 V152 H780 V186 H652 Z"
          fill={primaryBlue}
        />

        {/* S — Magenta */}
        <path
          d="M895 62 C875 51 845 50 834 62 C825 72 831 82 855 88 C893 97 912 115 908 145 C904 176 874 191 834 189 C810 188 791 180 780 171 L798 139 C812 150 833 155 849 154 C864 153 870 146 869 138 C868 128 855 123 833 117 C798 108 784 91 787 64 C790 36 818 22 854 23 C877 24 894 31 908 40 Z"
          fill={primaryMagenta}
        />
      </g>
    </svg>
  );
}
