import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export interface RibbonProps {
  children: ReactNode;
  className?: string;
}

/**
 * Notched mint ribbon banner inspired by the Registration Deadline banner on the poster.
 */
export function Ribbon({ children, className }: RibbonProps) {
  return (
    <div
      className={cn(
        "relative inline-flex max-w-full items-center justify-center border border-[var(--amber)]/55 bg-[var(--raised)] px-6 py-3 text-center text-[var(--cream)] shadow-[var(--shadow-1)] sm:px-12",
        "[clip-path:polygon(0%_0%,100%_0%,96%_50%,100%_100%,0%_100%,4%_50%)]",
        className
      )}
    >
      <div className="relative z-10 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 font-[family-name:var(--font-display)] text-[1.1875rem] font-bold sm:text-xl">
        {children}
      </div>
    </div>
  );
}
