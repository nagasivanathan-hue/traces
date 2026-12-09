import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export interface MarqueeProps {
  children: ReactNode;
  className?: string;
  pauseLabel?: string;
}

/**
 * Horizontal marquee that pauses on hover and collapses to a static wrapped grid
 * under prefers-reduced-motion to eliminate motion discomfort and CLS.
 */
export function Marquee({ children, className }: MarqueeProps) {
  return (
    <div
      className={cn(
        "group relative w-full overflow-hidden py-2",
        className
      )}
    >
      <div className="flex w-max gap-6 animate-marquee motion-reduce:w-full motion-reduce:flex-wrap motion-reduce:justify-center motion-reduce:animate-none">
        <div className="flex shrink-0 items-center gap-6 motion-reduce:shrink motion-reduce:flex-wrap motion-reduce:justify-center">
          {children}
        </div>
        <div
          aria-hidden="true"
          className="flex shrink-0 items-center gap-6 motion-reduce:hidden"
        >
          {children}
        </div>
      </div>
    </div>
  );
}
