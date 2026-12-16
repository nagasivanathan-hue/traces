import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Trophy } from "lucide-react";
import { EventsExplorerClient } from "@/components/events/EventsExplorerClient";
import { PaintBlob, TornEdge } from "@/components/graphics";
import { JsonLd } from "@/components/seo/JsonLd";
import { Badge, Card } from "@/components/ui";
import { REGISTRATION_FEE_DISPLAY, MAX_EVENTS_PER_PARTICIPANT } from "@/config/pricing";
import { siteConfig } from "@/config/site";
import { eventsData } from "@/data/events";
import { computePrizePoolSummary } from "@/lib/prizes";
import { loadPublicEvents } from "@/lib/public-data";
import { buildBreadcrumbJsonLd, buildPageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = buildPageMetadata({
  title: "Events & Competitions",
  description: `Browse ${eventsData.length} competitions across five cultural clusters of ${siteConfig.name} at ${siteConfig.venueFull}.`,
  path: "/events",
});

export default async function EventsPage() {
  const events = await loadPublicEvents();
  const prizeSummary = computePrizePoolSummary(events);
  const counts: Record<string, number> = {};
  for (const cat of siteConfig.categories) counts[cat.slug] = 0;
  for (const ev of events) {
    counts[ev.categorySlug] = (counts[ev.categorySlug] ?? 0) + 1;
  }

  return (
    <>
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Events", path: "/events" },
        ])}
      />
      <main className="min-h-[70vh] bg-[var(--bg)] pb-12 sm:pb-16">
        <section className="cream-surface border-b border-[var(--ink)]/12 bg-[var(--cream)] py-14 text-[var(--ink)] sm:py-20">
          <div className="mx-auto max-w-6xl space-y-8 px-4 sm:px-8">
            <div className="max-w-3xl">
              <Badge tone="blue">
                5 Clusters · {REGISTRATION_FEE_DISPLAY} · Max {MAX_EVENTS_PER_PARTICIPANT} Events
              </Badge>
              <h1 className="text-display-lg mt-4 text-[var(--ink)]">
                Events &amp; Competitions
              </h1>
              <p className="mt-3 text-base text-[var(--ink)]/85 sm:text-lg">
                Choose a cultural cluster or filter across {events.length} official{" "}
                {siteConfig.name} competitions on {siteConfig.dates.display} at {siteConfig.venue}.
              </p>
            </div>

            {/* Server-Computed Prize Pool Summary */}
            <div
              data-testid="events-prize-summary"
              className="rounded-[var(--radius-lg)] border border-[var(--ink)]/15 bg-white/80 p-5 shadow-[var(--shadow-1)]"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <Trophy className="h-5 w-5 text-[var(--maroon)]" aria-hidden="true" />
                  <div>
                    <p className="font-[family-name:var(--font-mono)] text-xs font-bold tracking-wider text-[var(--maroon)] uppercase">
                      Official Prize Pool Summary
                    </p>
                    <p className="font-[family-name:var(--font-display)] text-xl font-extrabold text-[var(--ink)]">
                      {prizeSummary.displayLabel}
                    </p>
                  </div>
                </div>
                <span className="text-xs font-semibold text-[var(--ink)]/75">
                  {prizeSummary.eventsWithPrizesCount} of {prizeSummary.totalEventsCount} events announced
                </span>
              </div>

              <div className="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
                {prizeSummary.perCluster.map((cluster) => (
                  <div
                    key={cluster.categorySlug}
                    className="rounded-[var(--radius-md)] border border-[var(--ink)]/12 bg-[var(--cream)] px-3.5 py-2.5"
                  >
                    <p className="text-xs font-bold text-[var(--ink)]">{cluster.categoryShortName}</p>
                    <p className="mt-0.5 font-[family-name:var(--font-mono)] text-xs font-extrabold text-[var(--maroon)]">
                      {cluster.displayLabel}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Cluster Cards Showcase */}
            <div aria-labelledby="clusters-overview-heading">
              <h2
                id="clusters-overview-heading"
                className="font-[family-name:var(--font-display)] text-xl font-extrabold text-[var(--ink)]"
              >
                Cultural Clusters
              </h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
                {siteConfig.categories.map((cat) => (
                  <Link key={cat.id} href={`/events/${cat.slug}`} className="group block">
                    <Card
                      interactive
                      accentVar={cat.cssVar}
                      className="flex h-full flex-col items-center border-[var(--ink)]/15 bg-[var(--cream)] p-5 text-center"
                    >
                      <PaintBlob colorToken={cat.colorToken} iconName={cat.iconName} size="sm" />
                      <Badge tone="paper" className="mt-3">
                        {counts[cat.slug] ?? 0} events
                      </Badge>
                      <h3 className="mt-2 font-[family-name:var(--font-display)] text-base font-extrabold text-[var(--ink)]">
                        {cat.name}
                      </h3>
                      <span className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-[var(--maroon)] group-hover:underline">
                        <span>Open Cluster</span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                    </Card>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </section>
        <TornEdge fill="var(--cream)" flip />

        <div className="mx-auto mt-10 max-w-6xl px-4 pb-12 sm:px-8 sm:pb-16">
          <Suspense fallback={null}>
            <EventsExplorerClient events={events} />
          </Suspense>
        </div>

        <TornEdge fill="var(--cream)" />
        <section
          aria-label="Events quick links"
          className="cream-surface bg-[var(--cream)] py-12 text-[var(--ink)]"
        >
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 sm:px-8">
            <p className="text-sm font-semibold text-[var(--ink)]">
              Ready to plan your 2-day itinerary or check clash-free slots?
            </p>
            <Link
              href="/schedule"
              className="inline-flex min-h-11 items-center gap-1.5 rounded-[var(--radius-pill)] bg-[var(--maroon)] px-5 py-2 text-sm font-extrabold text-[var(--cream)] hover:bg-[var(--maroon-bright)]"
            >
              <span>View Full Schedule</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </section>
      </main>
    </>
  );
}
