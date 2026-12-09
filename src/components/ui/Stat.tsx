import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export interface StatProps {
  value: string;
  label: string;
  accent?: string;
  icon?: ReactNode;
  className?: string;
}

export function Stat({
  value,
  label,
  accent = "var(--gold)",
  icon,
  className,
}: StatProps) {
  return (
    <div
      className={cn(
        "rounded-[var(--radius-md)] border border-[var(--border-soft)] bg-[var(--surface-card)] p-5 shadow-[var(--shadow-1)]",
        className
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span
          style={{ color: accent }}
          className="font-[family-name:var(--font-display)] text-3xl font-extrabold tracking-tight sm:text-4xl"
        >
          {value}
        </span>
        {icon ? <span className="text-[var(--dim)]">{icon}</span> : null}
      </div>
      <p className="mt-1.5 text-sm font-semibold tracking-wide text-[var(--dim)] uppercase">
        {label}
      </p>
    </div>
  );
}
