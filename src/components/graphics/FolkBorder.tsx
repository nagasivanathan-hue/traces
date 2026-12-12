import { cn } from "@/lib/cn";

export interface FolkBorderProps {
  side: "left" | "right" | "top" | "bottom";
  className?: string;
}

const MOTIF_COLORS = [
  "var(--maroon-bright)",
  "var(--amber)",
  "var(--gold)",
  "var(--rose)",
  "var(--leaf)",
  "var(--teal)",
  "var(--orchid)",
];

/**
 * Procedural Indian folk-geometry border inspired by Warli / Madhubani / Kolam motifs.
 * Pure Server Component SVG for zero client JS overhead on the critical path.
 */
export function FolkBorder({ side, className }: FolkBorderProps) {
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
        <svg viewBox="0 0 1200 32" preserveAspectRatio="none" className="h-full w-full">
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
    <div
      aria-hidden="true"
      className={cn(
        "pointer-events-none h-full overflow-hidden select-none",
        "w-3 sm:w-5 lg:w-12",
        className
      )}
    >
      <svg viewBox="0 0 64 900" preserveAspectRatio="xMidYMin slice" className="h-full w-full">
        {Array.from({ length: 15 }).map((_, i) => {
          const y = i * 60;
          const c1 = MOTIF_COLORS[i % MOTIF_COLORS.length];
          const c2 = MOTIF_COLORS[(i + 1) % MOTIF_COLORS.length];
          const c3 = MOTIF_COLORS[(i + 3) % MOTIF_COLORS.length];
          const flip = side === "right" ? -1 : 1;

          return (
            <g key={i} transform={`translate(0, ${y})`}>
              <polygon
                points={flip === 1 ? "0,0 56,30 0,60" : "64,0 8,30 64,60"}
                fill={c1}
                opacity="0.92"
              />
              <polygon
                points={
                  flip === 1
                    ? "8,30 24,18 40,30 24,42"
                    : "56,30 40,18 24,30 40,42"
                }
                fill={c2}
              />
              <circle cx={flip === 1 ? 24 : 40} cy="30" r="4.5" fill="var(--ivory)" />
              <circle cx={flip === 1 ? 54 : 10} cy="12" r="3.5" fill={c3} />
              <circle cx={flip === 1 ? 54 : 10} cy="48" r="3.5" fill={c1} />
            </g>
          );
        })}
      </svg>
    </div>
  );
}
