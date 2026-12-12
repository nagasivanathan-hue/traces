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
    <div className="rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-alt)] p-4 text-[var(--text)] shadow-[var(--shadow-1)]">
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <span className="rounded-[var(--radius-pill)] bg-[var(--gold)] px-3 py-0.5 font-[family-name:var(--font-mono)] text-xs font-extrabold text-[var(--night)] uppercase">
          Events in this Cluster ({events.length})
        </span>
        <span className="text-xs font-semibold text-[var(--text-muted)]">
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
              className={`inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-[var(--radius-pill)] px-4 py-1.5 text-xs font-bold transition-colors ${
                active
                  ? "bg-[var(--blue)] text-[var(--cream)] ring-2 ring-[var(--accent,var(--blue))] ring-offset-1 shadow-[var(--shadow-1)]"
                  : "border border-[var(--border)] bg-[var(--surface-card)] text-[var(--text)] hover:border-[var(--accent,var(--blue))] hover:bg-[var(--blue-tint)]"
              }`}
            >
              {active ? (
                <span
                  aria-hidden="true"
                  className="h-2 w-2 shrink-0 rounded-full bg-[var(--accent,var(--blue))]"
                />
              ) : null}
              <span>{ev.title}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
