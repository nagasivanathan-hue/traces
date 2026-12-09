import type { Metadata } from "next";
import { AddFestivalCalendarButton } from "@/components/home/AddFestivalCalendarButton";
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
      <main className="min-h-[70vh] bg-[var(--bg)] py-12 sm:py-16">
        <div className="mx-auto max-w-5xl px-4 sm:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-2xl">
              <Badge tone="blue">2-Day Timeline · IST</Badge>
              <h1 className="text-display-lg mt-4 text-[var(--text)]">
                Festival Schedule
              </h1>
              <p className="mt-3 text-base text-[var(--text-muted)] sm:text-lg">
                {siteConfig.dates.display} at {siteConfig.venueFull}. Filter by category or
                view your saved shortlist.
              </p>
            </div>
            <AddFestivalCalendarButton variant="secondary" />
          </div>

          <div className="mt-10">
            <ScheduleClient
              slots={scheduleSlots}
              registeredEventSlugs={bundle.registeredSlugs}
              participantCode={bundle.participant?.participantCode}
            />
          </div>
        </div>
      </main>
    </>
  );
}
