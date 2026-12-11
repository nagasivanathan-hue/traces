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
  ink: "border border-[var(--border-strong)]/50 bg-[var(--raised)] text-[var(--ivory)]",
  paper: "border border-[var(--border-strong)]/40 bg-[var(--raised)] text-[var(--ivory)]",
  blue: "bg-[var(--blue)] text-[var(--cream)]",
  magenta: "bg-[var(--magenta)] text-[var(--night)]",
  teal: "bg-[var(--aqua)] text-[var(--night)]",
  orange: "bg-[var(--orange)] text-[var(--night)]",
  purple: "bg-[var(--violet)] text-[var(--night)]",
  gold: "bg-[var(--gold)] text-[var(--night)]",
  crimson: "bg-[var(--red)] text-[var(--night)]",
};

export function Badge({ tone = "ink", className, children, ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-[var(--radius-pill)] px-3 py-1 text-xs font-extrabold tracking-wide uppercase",
        TONE_CLASSES[tone],
        className
      )}
      {...props}
    >
      {children}
    </span>
  );
}
