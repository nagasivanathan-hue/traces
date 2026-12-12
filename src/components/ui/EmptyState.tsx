import type { ReactNode } from "react";
import { Mascot } from "@/components/graphics";
import { cn } from "@/lib/cn";

export interface EmptyStateProps {
  title: string;
  description: string;
  icon?: ReactNode;
  action?: ReactNode;
  headingAs?: "h2" | "h3";
  className?: string;
}

export function EmptyState({
  title,
  description,
  icon,
  action,
  headingAs = "h2",
  className,
}: EmptyStateProps) {
  const Heading = headingAs;
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-[var(--radius-lg)] border-2 border-dashed border-[var(--border-strong)]/50 bg-[var(--surface-card)] px-6 py-12 text-center shadow-[var(--shadow-1)]",
        className
      )}
    >
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full border border-[var(--border-strong)]/40 bg-[var(--raised)] text-[var(--aqua)] shadow-[var(--shadow-1)]">
        {icon ?? <Mascot variant="head" size="sm" decorative />}
      </div>
      <Heading className="font-[family-name:var(--font-display)] text-xl font-bold text-[var(--ivory)]">
        {title}
      </Heading>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-[var(--soft)]">
        {description}
      </p>
      {action ? <div className="mt-6">{action}</div> : null}
    </div>
  );
}
