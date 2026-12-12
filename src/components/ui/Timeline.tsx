import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { EmptyState } from "./EmptyState";

export interface TimelineEntry {
  id: string;
  time: string;
  title: string;
  subtitle?: string;
  badge?: ReactNode;
  accent?: string;
}

export interface TimelineProps {
  items: TimelineEntry[];
  emptyTitle?: string;
  emptyDescription?: string;
  className?: string;
}

export function Timeline({
  items,
  emptyTitle = "Schedule releasing soon",
  emptyDescription = "Confirmed timings and stage slots will appear here once published.",
  className,
}: TimelineProps) {
  if (items.length === 0) {
    return <EmptyState title={emptyTitle} description={emptyDescription} className={className} />;
  }

  return (
    <ol className={cn("relative space-y-6 border-l-2 border-[var(--border-strong)] pl-6", className)}>
      {items.map((item) => (
        <li key={item.id} className="relative">
          <span
            aria-hidden="true"
            style={{ backgroundColor: item.accent ?? "var(--aqua)" }}
            className="absolute top-1.5 -left-[33px] h-4 w-4 rounded-full border-2 border-[var(--night)] shadow-xs"
          />
          <div className="rounded-[var(--radius-md)] border border-[var(--border-soft)] bg-[var(--surface-card)] p-4 shadow-[var(--shadow-1)]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-[family-name:var(--font-mono)] text-xs font-bold tracking-wide text-[var(--aqua)] uppercase">
                {item.time}
              </span>
              {item.badge}
            </div>
            <p className="mt-1 font-[family-name:var(--font-display)] text-lg font-bold text-[var(--text)]">
              {item.title}
            </p>
            {item.subtitle ? (
              <p className="mt-1 text-sm text-[var(--text-body)]">{item.subtitle}</p>
            ) : null}
          </div>
        </li>
      ))}
    </ol>
  );
}
