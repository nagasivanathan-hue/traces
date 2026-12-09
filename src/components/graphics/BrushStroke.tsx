import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export interface BrushStrokeProps {
  children?: ReactNode;
  className?: string;
  color?: string;
}

/**
 * Gold dry-brush sweep SVG used behind the script tagline and section emphasis.
 */
export function BrushStroke({
  children,
  className,
  color = "var(--gold)",
}: BrushStrokeProps) {
  return (
    <div className={cn("relative inline-flex max-w-full items-center justify-center px-6 py-3 sm:px-8", className)}>
      <svg
        aria-hidden="true"
        viewBox="0 0 640 96"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 h-full w-full"
      >
        {/* Main dry-brush body */}
        <path
          d="M22 24 C150 10 470 12 612 22 C632 24 636 42 622 50 C634 58 625 74 598 76 C450 84 165 86 24 72 C8 70 4 56 16 46 C4 38 8 26 22 24 Z"
          fill={color}
        />
        {/* Feathered bristles */}
        <path
          d="M6 34 L48 31 M588 18 L636 20 M12 64 L62 67 M576 74 L632 71"
          stroke={color}
          strokeWidth="4"
          strokeLinecap="round"
          opacity="0.7"
        />
        {/* Warm highlight streak */}
        <path
          d="M64 36 C210 28 420 29 564 38"
          stroke="var(--ivory)"
          strokeWidth="6"
          strokeLinecap="round"
          opacity="0.22"
        />
      </svg>
      {children ? <div className="relative z-10">{children}</div> : null}
    </div>
  );
}
