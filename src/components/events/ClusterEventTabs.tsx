import Link from "next/link";
import type { EventItem } from "@/data/events";
import { siteConfig } from "@/config/site";

export function ClusterEventTabs({
  events,
  activeSlug,
}: {
  events: EventItem[];
  activeSlug?: string;
}) {
  return (
    <div className="rounded-[var(--radius-lg)] border-2 border-[var(--gold)]/60 bg-[var(--plum)] p-4 text-[var(--ivory)] shadow-[var(--shadow-1)]">
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <span className="rounded-[var(--radius-pill)] bg-[var(--gold)] px-3 py-0.5 font-[family-name:var(--font-mono)] text-xs font-extrabold text-[var(--ink)] uppercase">
          Events in this Cluster ({events.length})
        </span>
        <span className="text-xs text-[var(--plum-muted)]">
          {siteConfig.dates.displayShort}
        </span>
      </div>
      <nav aria-label="Cluster events" className="flex gap-2 overflow-x-auto pb-1">
        {events.map((ev) => {
          const active = ev.slug === activeSlug;
          return (
            <Link
              key={ev.slug}
              href={`/events/${ev.slug}`}
              aria-current={active ? "page" : undefined}
              className={`inline-flex min-h-10 shrink-0 items-center rounded-[var(--radius-pill)] px-4 py-1.5 text-xs font-bold transition-colors ${
                active
                  ? "bg-[var(--gold)] text-[var(--ink)]"
                  : "border border-[var(--ivory)]/20 bg-[var(--plum-surface)] text-[var(--ivory)] hover:bg-[var(--ivory)] hover:text-[var(--plum)]"
              }`}
            >
              {ev.title}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
