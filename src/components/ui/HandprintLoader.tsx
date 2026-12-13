"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/cn";

export interface HandprintLoaderProps {
  delayMs?: number;
  label?: string;
  className?: string;
}

const EQ_BARS = [
  { color: "bg-[var(--maroon-bright)]", delay: "0ms" },
  { color: "bg-[var(--amber)]", delay: "140ms" },
  { color: "bg-[var(--gold)]", delay: "280ms" },
  { color: "bg-[var(--cream)]", delay: "420ms" },
];

/**
 * Kinetic festival loader capsule (orbital dual-ring crest + staggered equalizer wave).
 * Waits delayMs (default 500ms) before appearing to eliminate fast-navigation flicker,
 * respects prefers-reduced-motion, and exposes polite status semantics.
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
        <div className="inline-flex items-center gap-3.5 rounded-[var(--radius-pill)] border border-[var(--amber)]/45 bg-[var(--surface)]/95 px-4 py-2.5 shadow-[var(--shadow-2)] backdrop-blur-md">
          {/* Dual Counter-Rotating Orbital Crest */}
          <div className="relative flex h-8 w-8 shrink-0 items-center justify-center" aria-hidden="true">
            <svg viewBox="0 0 36 36" className="animate-orbit-cw absolute inset-0 h-full w-full">
              <circle
                cx="18"
                cy="18"
                r="15"
                fill="none"
                stroke="var(--gold)"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeDasharray="42 54"
              />
            </svg>
            <svg viewBox="0 0 36 36" className="animate-orbit-ccw absolute inset-0 h-full w-full">
              <circle
                cx="18"
                cy="18"
                r="10"
                fill="none"
                stroke="var(--maroon-bright)"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeDasharray="24 40"
              />
            </svg>
            <span className="h-2 w-2 rotate-45 bg-[var(--gold)]" />
          </div>

          {/* Staggered Rhythm Equalizer Bars */}
          <div className="flex h-5 items-end gap-1" aria-hidden="true">
            {EQ_BARS.map((bar, idx) => (
              <span
                key={idx}
                style={{ animationDelay: bar.delay }}
                className={cn("animate-eq-bar h-full w-1 rounded-full", bar.color)}
              />
            ))}
          </div>

          <span className="font-[family-name:var(--font-mono)] text-[11px] font-bold tracking-[0.2em] text-[var(--cream)] uppercase">
            TRACES &apos;27
          </span>
          <span className="sr-only">{label}</span>
        </div>
      ) : (
        <span className="sr-only">{label}</span>
      )}
    </div>
  );
}
