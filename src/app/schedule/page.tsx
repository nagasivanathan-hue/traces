import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { AddFestivalCalendarButton } from "@/components/home/AddFestivalCalendarButton";
import { TornEdge } from "@/components/graphics";
import { ScheduleClient } from "@/components/schedule/ScheduleClient";
import { JsonLd } from "@/components/seo/JsonLd";
import { Badge } from "@/components/ui";
import { siteConfig } from "@/config/site";
import { getAuthenticatedParticipantBundle } from "@/lib/participant-session";
import { loadPublicSchedules } from "@/lib/public-data";
import { buildBreadcrumbJsonLd, buildPageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = buildPageMetadata({
  title: "Schedule",
  description: `Two-day festival schedule for ${siteConfig.name} 2027 (${siteConfig.dates.display}) at ${siteConfig.venueFull}.`,
  path: "/schedule",
});

export default async function SchedulePage() {
  const [bundle, scheduleSlots] = await Promise.all([
    getAuthenticatedParticipantBundle(),
    loadPublicSchedules(),
  ]);
  return (
    <>
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Schedule", path: "/schedule" },
        ])}
      />
      <main className="min-h-[70vh] bg-[var(--bg)] pb-12 sm:pb-16">
        <section className="cream-surface border-b border-[var(--ink)]/12 bg-[var(--cream)] py-14 text-[var(--ink)] sm:py-24">
          <div className="mx-auto flex max-w-5xl flex-wrap items-end justify-between gap-4 px-4 sm:px-8">
            <div className="max-w-2xl">
              <Badge tone="blue">2-Day Timeline · IST</Badge>
              <h1 className="text-display-lg mt-4 text-[var(--ink)]">
                Festival Schedule
              </h1>
              <p className="mt-3 text-base text-[var(--ink)]/85 sm:text-lg">
                {siteConfig.dates.display} at {siteConfig.venueFull}. Filter by category or
                view your saved shortlist.
              </p>
            </div>
            <AddFestivalCalendarButton
              variant="secondary"
              className="border-[var(--ink)]/45 text-[var(--ink)] hover:border-[var(--maroon)] hover:bg-[var(--maroon)]/10 hover:text-[var(--maroon)]"
            />
          </div>
        </section>
        <TornEdge fill="var(--cream)" flip />

        <div className="mx-auto mt-10 max-w-5xl px-4 pb-12 sm:px-8 sm:pb-16">
          <ScheduleClient
            slots={scheduleSlots}
            registeredEventSlugs={bundle.registeredSlugs}
          />
        </div>

        <TornEdge fill="var(--cream)" />
        <section
          aria-label="Schedule quick navigation"
          className="cream-surface bg-[var(--cream)] py-16 text-[var(--ink)]"
        >
          <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-4 sm:px-8">
            <p className="text-sm font-semibold text-[var(--ink)]">
              Explore competition rules, team sizes, and venue details before registering.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link
                href="/events"
                className="inline-flex min-h-11 items-center gap-1.5 rounded-[var(--radius-pill)] bg-[var(--maroon)] px-5 py-2 text-sm font-extrabold text-[var(--cream)] hover:bg-[var(--maroon-bright)]"
              >
                <span>Browse All Events</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/explore"
                className="inline-flex min-h-11 items-center gap-1.5 rounded-[var(--radius-pill)] border border-[var(--ink)]/35 px-4 py-2 text-sm font-semibold text-[var(--ink)] hover:border-[var(--maroon)] hover:bg-[var(--maroon)]/10"
              >
                <span>Campus Map</span>
              </Link>
            </div>
          </div>
        </section>
      </main>
    </>
  );
}
