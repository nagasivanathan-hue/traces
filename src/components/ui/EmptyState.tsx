import type { ReactNode } from "react";
import { Sparkles } from "lucide-react";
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
        "flex flex-col items-center justify-center rounded-[var(--radius-lg)] border-2 border-dashed border-[var(--ink)]/20 bg-[var(--paper)]/70 px-6 py-12 text-center",
        className
      )}
    >
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[var(--ivory)] text-[var(--blue)] shadow-[var(--shadow-1)]">
        {icon ?? <Sparkles className="h-6 w-6" aria-hidden="true" />}
      </div>
      <Heading className="font-[family-name:var(--font-display)] text-xl font-bold text-[var(--ink)]">
        {title}
      </Heading>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-[var(--muted)]">
        {description}
      </p>
      {action ? <div className="mt-6">{action}</div> : null}
    </div>
  );
}
