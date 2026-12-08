"use client";

import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { cn } from "@/lib/cn";

export interface FolkBorderProps {
  side: "left" | "right" | "top" | "bottom";
  className?: string;
}

const MOTIF_COLORS = [
  "var(--magenta)",
  "var(--gold)",
  "var(--blue)",
  "var(--orange)",
  "var(--teal)",
  "var(--purple)",
  "var(--crimson)",
];

/**
 * Procedural Indian folk-geometry border inspired by Warli / Madhubani / Kolam motifs.
 * Collapses cleanly on narrow viewports and applies subtle parallax when motion is enabled.
 */
export function FolkBorder({ side, className }: FolkBorderProps) {
  const prefersReducedMotion = useReducedMotion();
  const { scrollY } = useScroll();
  const yParallax = useTransform(scrollY, [0, 800], [0, side === "left" ? -32 : 32]);

  const isVertical = side === "left" || side === "right";

  if (!isVertical) {
    return (
      <div
        aria-hidden="true"
        className={cn(
          "pointer-events-none w-full overflow-hidden select-none",
          "h-3 sm:h-4 lg:h-6",
          className
        )}
      >
        <svg
          viewBox="0 0 1200 32"
          preserveAspectRatio="none"
          className="h-full w-full"
        >
          {Array.from({ length: 24 }).map((_, i) => {
            const x = i * 50;
            const color = MOTIF_COLORS[i % MOTIF_COLORS.length];
            const nextColor = MOTIF_COLORS[(i + 2) % MOTIF_COLORS.length];
            return (
              <g key={i} transform={`translate(${x}, 0)`}>
                <polygon
                  points={side === "top" ? "0,0 25,28 50,0" : "0,32 25,4 50,32"}
                  fill={color}
                  opacity="0.9"
                />
                <circle cx="25" cy={side === "top" ? 9 : 23} r="4" fill="var(--ivory)" />
                <circle cx="50" cy="16" r="3" fill={nextColor} />
              </g>
            );
          })}
        </svg>
      </div>
    );
  }

  return (
    <motion.div
      aria-hidden="true"
      style={prefersReducedMotion ? undefined : { y: yParallax }}
      className={cn(
        "pointer-events-none h-full overflow-hidden select-none",
        "w-3 sm:w-5 lg:w-12",
        className
      )}
    >
      <svg
        viewBox="0 0 64 900"
        preserveAspectRatio="xMidYMin slice"
        className="h-full w-full"
      >
        {/* Geometric zigzag & diamond Warli strip */}
        {Array.from({ length: 15 }).map((_, i) => {
          const y = i * 60;
          const c1 = MOTIF_COLORS[i % MOTIF_COLORS.length];
          const c2 = MOTIF_COLORS[(i + 1) % MOTIF_COLORS.length];
          const c3 = MOTIF_COLORS[(i + 3) % MOTIF_COLORS.length];
          const flip = side === "right" ? -1 : 1;

          return (
            <g key={i} transform={`translate(0, ${y})`}>
              {/* Outer triangle */}
              <polygon
                points={
                  flip === 1
                    ? "0,0 56,30 0,60"
                    : "64,0 8,30 64,60"
                }
                fill={c1}
                opacity="0.92"
              />
              {/* Inner diamond / leaf */}
              <polygon
                points={
                  flip === 1
                    ? "8,30 24,18 40,30 24,42"
                    : "56,30 40,18 24,30 40,42"
                }
                fill={c2}
              />
              {/* Kolam dot */}
              <circle
                cx={flip === 1 ? 24 : 40}
                cy="30"
                r="4.5"
                fill="var(--ivory)"
              />
              {/* Accent bead row */}
              <circle cx={flip === 1 ? 54 : 10} cy="12" r="3.5" fill={c3} />
              <circle cx={flip === 1 ? 54 : 10} cy="48" r="3.5" fill={c1} />
            </g>
          );
        })}
      </svg>
    </motion.div>
  );
}
