import type { HTMLAttributes } from "react";
import { cn } from "@/lib/cn";

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?:
    | "ink"
    | "paper"
    | "blue"
    | "magenta"
    | "teal"
    | "orange"
    | "purple"
    | "gold"
    | "crimson";
}

const TONE_CLASSES: Record<NonNullable<BadgeProps["tone"]>, string> = {
  ink: "bg-[var(--ink)] text-[var(--ivory)]",
  paper: "border border-[var(--border)] bg-[var(--paper)] text-[var(--ink)]",
  blue: "bg-[var(--blue)] text-white",
  magenta: "bg-[var(--magenta-hover)] text-white",
  teal: "bg-[var(--teal-deep)] text-white",
  orange: "bg-[var(--orange)] text-[var(--ink)]",
  purple: "bg-[var(--purple)] text-white",
  gold: "bg-[var(--gold)] text-[var(--ink)]",
  crimson: "bg-[var(--crimson)] text-white",
};

export function Badge({ tone = "ink", className, children, ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-[var(--radius-pill)] px-3 py-1 text-xs font-bold tracking-wide uppercase",
        TONE_CLASSES[tone],
        className
      )}
      {...props}
    >
      {children}
    </span>
  );
}
