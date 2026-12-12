import type { CSSProperties, HTMLAttributes } from "react";
import { cn } from "@/lib/cn";

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  accentVar?: string;
  interactive?: boolean;
}

export function Card({
  accentVar = "var(--amber)",
  interactive = false,
  className,
  style,
  children,
  ...props
}: CardProps) {
  const customStyle: CSSProperties = {
    ["--accent" as string]: accentVar,
    borderTopColor: accentVar,
    ...style,
  };

  const hasCustomBg = Boolean(className && /(?:^|\s)bg-/.test(className));

  return (
    <div
      style={customStyle}
      className={cn(
        "relative min-w-0 max-w-full rounded-[var(--radius-lg)] border border-[var(--border-soft)] border-t-2 p-5 shadow-[var(--shadow-1)] sm:p-6",
        "before:pointer-events-none before:absolute before:inset-0 before:rounded-[inherit] before:border before:border-white/5",
        !hasCustomBg && "bg-[var(--surface-card)] text-[var(--text)]",
        interactive &&
          "night-card-interactive transition-all duration-[var(--dur-2)] ease-[var(--ease-standard)] hover:-translate-y-1 hover:border-[var(--accent)]/65",
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}
