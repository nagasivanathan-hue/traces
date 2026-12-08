"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/cn";

export interface CountdownParts {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  isLive: boolean;
}

export function computeCountdown(targetIso: string, nowMs: number = Date.now()): CountdownParts {
  const targetMs = new Date(targetIso).getTime();
  const diff = targetMs - nowMs;
  if (Number.isNaN(targetMs) || diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, isLive: true };
  }
  const totalSeconds = Math.floor(diff / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return { days, hours, minutes, seconds, isLive: false };
}

export interface CountdownProps {
  targetIso: string;
  liveLabel?: string;
  className?: string;
}

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

export function Countdown({
  targetIso,
  liveLabel = "TRACES is live",
  className,
}: CountdownProps) {
  const [parts, setParts] = useState<CountdownParts | null>(null);

  useEffect(() => {
    const update = () => setParts(computeCountdown(targetIso, Date.now()));
    update();
    const timer = setInterval(update, 1000);
    return () => clearInterval(timer);
  }, [targetIso]);

  if (parts?.isLive) {
    return (
      <div
        role="status"
        aria-live="polite"
        className={cn(
          "inline-flex min-h-16 items-center gap-2 rounded-[var(--radius-pill)] bg-[var(--magenta-deep)] px-6 py-3 font-[family-name:var(--font-display)] text-lg font-extrabold text-[var(--ivory)] shadow-[var(--shadow-2)]",
          className
        )}
      >
        <span className="h-2.5 w-2.5 rounded-full bg-[var(--gold)] motion-safe:animate-ping" />
        <span>{liveLabel}</span>
      </div>
    );
  }

  const cells = [
    { label: "Days", value: parts ? String(parts.days).padStart(2, "0") : "--" },
    { label: "Hrs", value: parts ? pad2(parts.hours) : "--" },
    { label: "Min", value: parts ? pad2(parts.minutes) : "--" },
    { label: "Sec", value: parts ? pad2(parts.seconds) : "--" },
  ];

  return (
    <div
      aria-label="Countdown to TRACES 2027"
      className={cn("inline-flex items-center gap-2 sm:gap-3", className)}
    >
      {cells.map((cell) => (
        <div
          key={cell.label}
          className="flex w-16 flex-col items-center rounded-[var(--radius-md)] border border-[var(--ink)]/12 bg-[var(--ivory)] px-2 py-2.5 shadow-[var(--shadow-1)] sm:w-20 sm:py-3"
        >
          <span className="font-[family-name:var(--font-mono)] text-2xl font-bold tabular-nums text-[var(--ink)] sm:text-3xl">
            {cell.value}
          </span>
          <span className="mt-0.5 text-[11px] font-bold tracking-wider text-[var(--muted)] uppercase">
            {cell.label}
          </span>
        </div>
      ))}
    </div>
  );
}
