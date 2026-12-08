import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export interface TicketProps {
  children: ReactNode;
  className?: string;
}

/**
 * Gold notched festival ticket with inner dashed stitching.
 */
export function Ticket({ children, className }: TicketProps) {
  return (
    <div
      style={{ backgroundImage: "var(--gradient-gold)" }}
      className={cn(
        "relative inline-flex items-center justify-center rounded-[var(--radius-sm)] px-6 py-3 text-[var(--ink)] shadow-[var(--shadow-2)]",
        className
      )}
    >
      {/* Left & right circular ticket notches */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 -left-2.5 h-5 w-5 -translate-y-1/2 rounded-full bg-[var(--bg)]"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 -right-2.5 h-5 w-5 -translate-y-1/2 rounded-full bg-[var(--bg)]"
      />
      {/* Inner dashed stitching */}
      <div className="rounded-[4px] border border-dashed border-[var(--ink)]/35 px-4 py-1.5 text-center">
        {children}
      </div>
    </div>
  );
}
