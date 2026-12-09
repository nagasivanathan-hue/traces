"use client";

import { useEffect, useState } from "react";
import { HandPrint } from "@/components/graphics";
import { cn } from "@/lib/cn";

export interface HandprintLoaderProps {
  delayMs?: number;
  label?: string;
  className?: string;
}

/**
 * Branded handprint stamp loader that waits delayMs (default 500ms) before becoming
 * visible to eliminate fast-navigation flicker, respects prefers-reduced-motion,
 * and exposes status semantics for assistive technologies.
 */
export function HandprintLoader({
  delayMs = 500,
  label = "Loading TRACES 2027…",
  className,
}: HandprintLoaderProps) {
  const [visible, setVisible] = useState(delayMs <= 0);

  useEffect(() => {
    if (delayMs <= 0) return;
    const timer = window.setTimeout(() => setVisible(true), delayMs);
    return () => window.clearTimeout(timer);
  }, [delayMs]);

  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        "flex items-center justify-center transition-opacity duration-200 motion-reduce:transition-none",
        visible ? "opacity-100" : "pointer-events-none opacity-0",
        className
      )}
    >
      {visible ? (
        <div className="flex flex-col items-center gap-3 rounded-[var(--radius-lg)] border border-[var(--border-strong)]/40 bg-[var(--surface-card)] px-6 py-5 shadow-[var(--glow-magenta)]">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[var(--magenta)]/15 text-[var(--magenta-text)] motion-safe:animate-pulse">
            <HandPrint className="h-8 w-8" />
          </div>
          <p className="text-xs font-bold tracking-wider text-[var(--ivory)] uppercase">
            {label}
          </p>
        </div>
      ) : (
        <span className="sr-only">{label}</span>
      )}
    </div>
  );
}
