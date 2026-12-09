import type { CSSProperties, HTMLAttributes } from "react";
import { cn } from "@/lib/cn";

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  accentVar?: string;
  interactive?: boolean;
}

export function Card({
  accentVar = "var(--magenta)",
  interactive = false,
  className,
  style,
  children,
  ...props
}: CardProps) {
  const customStyle: CSSProperties = {
    ["--accent" as string]: accentVar,
    ...style,
  };

  const hasCustomBg = Boolean(className && /(?:^|\s)bg-/.test(className));

  return (
    <div
      style={customStyle}
      className={cn(
        "relative min-w-0 max-w-full rounded-[var(--radius-lg)] border border-[var(--ink)]/12 p-5 shadow-[var(--shadow-1)] sm:p-6",
        !hasCustomBg && "bg-[var(--ivory)]",
        interactive &&
          "transition-all duration-[var(--dur-2)] ease-[var(--ease-standard)] hover:-translate-y-1 hover:border-[var(--accent)]/60 hover:shadow-[0_14px_30px_-8px_color-mix(in_srgb,var(--accent)_30%,transparent)]",
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}
