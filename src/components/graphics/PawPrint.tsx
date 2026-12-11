import { cn } from "@/lib/cn";

export interface PawPrintProps {
  className?: string;
  label?: string;
}

/**
 * TRACES '27 Lion Paw Print glyph — warm amber cursor trail & click-stamp motif.
 * Uses currentColor so parent tokens control amber/gold rendering cleanly.
 */
export function PawPrint({ className, label }: PawPrintProps) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden={label ? undefined : "true"}
      aria-label={label}
      role={label ? "img" : undefined}
      className={cn("select-none text-[var(--amber)]", className)}
    >
      {/* Four curved lion toe pads */}
      <ellipse cx="16" cy="24" rx="5.5" ry="7.8" transform="rotate(-18 16 24)" fill="currentColor" />
      <ellipse cx="27" cy="15" rx="5.6" ry="8.2" transform="rotate(-6 27 15)" fill="currentColor" />
      <ellipse cx="38" cy="15" rx="5.6" ry="8.2" transform="rotate(6 38 15)" fill="currentColor" />
      <ellipse cx="49" cy="24" rx="5.5" ry="7.8" transform="rotate(18 49 24)" fill="currentColor" />
      {/* Tri-lobed main lion pad */}
      <path
        d="M19 39c0-7.5 6.2-12 13-12s13 4.5 13 12c0 6.2-4.2 11.5-8.5 11.5-2.1 0-3.2-.9-4.5-.9s-2.4.9-4.5.9C23.2 50.5 19 45.2 19 39z"
        fill="currentColor"
      />
    </svg>
  );
}
