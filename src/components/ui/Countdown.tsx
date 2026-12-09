"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/cn";

export interface CountdownParts {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  isLive: boolean;
  isCompleted?: boolean;
}

export function computeCountdown(
  targetIso: string,
  nowMs: number = Date.now(),
  endIso?: string
): CountdownParts {
  const targetMs = new Date(targetIso).getTime();
  const endMs = endIso ? new Date(endIso).getTime() : NaN;
  if (endIso && !Number.isNaN(endMs) && nowMs > endMs) {
    return {
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      isLive: false,
      isCompleted: true,
    };
  }
  const diff = targetMs - nowMs;
  if (Number.isNaN(targetMs) || diff <= 0) {
    return {
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      isLive: true,
      ...(endIso ? { isCompleted: false } : {}),
    };
  }
  const totalSeconds = Math.floor(diff / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return {
    days,
    hours,
    minutes,
    seconds,
    isLive: false,
    ...(endIso ? { isCompleted: false } : {}),
  };
}

export interface CountdownProps {
  targetIso: string;
  endIso?: string;
  initialNowMs?: number;
  liveLabel?: string;
  completedLabel?: string;
  className?: string;
}

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

export function Countdown({
  targetIso,
  endIso,
  initialNowMs,
  liveLabel = "TRACES is live",
  completedLabel = "TRACES 2027 Concluded",
  className,
}: CountdownProps) {
  const [parts, setParts] = useState<CountdownParts>(() =>
    computeCountdown(targetIso, initialNowMs ?? Date.now(), endIso)
  );

  useEffect(() => {
    const update = () => setParts(computeCountdown(targetIso, Date.now(), endIso));
    const timer = setInterval(update, 1000);
    return () => clearInterval(timer);
  }, [targetIso, endIso]);

  if (parts.isCompleted) {
    return (
      <div
        role="status"
        aria-live="polite"
        className={cn(
          "inline-flex min-h-16 items-center gap-2 rounded-[var(--radius-pill)] border border-[var(--border-strong)] bg-[var(--surface)] px-6 py-3 font-[family-name:var(--font-display)] text-lg font-extrabold text-[var(--ivory)] shadow-[var(--shadow-2)]",
          className
        )}
      >
        <span>{completedLabel}</span>
      </div>
    );
  }

  if (parts.isLive) {
    return (
      <div
        role="status"
        aria-live="polite"
        className={cn(
          "inline-flex min-h-16 items-center gap-2 rounded-[var(--radius-pill)] bg-[linear-gradient(135deg,#FF2D9B,#FF8A1F,#FFC62E)] px-6 py-3 font-[family-name:var(--font-display)] text-lg font-extrabold text-[var(--night)] shadow-[var(--glow-magenta)]",
          className
        )}
      >
        <span className="h-2.5 w-2.5 rounded-full bg-[var(--night)] motion-safe:animate-ping" />
        <span>{liveLabel}</span>
      </div>
    );
  }

  const cells = [
    { label: "Days", value: String(parts.days).padStart(2, "0") },
    { label: "Hrs", value: pad2(parts.hours) },
    { label: "Min", value: pad2(parts.minutes) },
    { label: "Sec", value: pad2(parts.seconds) },
  ];

  return (
    <div
      aria-label="Countdown to TRACES 2027"
      className={cn("inline-flex max-w-full flex-wrap items-center justify-center gap-2 sm:gap-3", className)}
    >
      {cells.map((cell) => (
        <div
          key={cell.label}
          className="relative flex min-w-[3.75rem] flex-col items-center overflow-hidden rounded-[var(--radius-md)] border border-[var(--border-strong)]/40 bg-[var(--surface)] px-2 pt-3 pb-2.5 shadow-[var(--shadow-1)] sm:min-w-[5rem] sm:pt-3.5 sm:pb-3"
        >
          <span
            aria-hidden="true"
            style={{ backgroundImage: "var(--gradient-festival)" }}
            className="pointer-events-none absolute inset-x-0 top-0 h-[3px]"
          />
          <span
            suppressHydrationWarning
            className="font-[family-name:var(--font-mono)] text-xl font-bold tabular-nums text-[var(--ivory)] sm:text-3xl"
          >
            {cell.value}
          </span>
          <span className="mt-0.5 text-[11px] font-bold tracking-wider text-[var(--dim)] uppercase">
            {cell.label}
          </span>
        </div>
      ))}
    </div>
  );
}
