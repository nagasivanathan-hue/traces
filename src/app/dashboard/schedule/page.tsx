import type { Metadata } from "next";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { ScheduleClient } from "@/components/schedule/ScheduleClient";
import { scheduleData } from "@/data/schedule";
import { requireParticipantBundleOrRedirect } from "@/lib/participant-session";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = {
  ...buildPageMetadata({
    title: "My Personal Schedule",
    description: "Personalized Day 1 & Day 2 timetable and conflict checker for TRACES 2027.",
    path: "/dashboard/schedule",
  }),
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function DashboardSchedulePage() {
  const bundle = await requireParticipantBundleOrRedirect("/dashboard/schedule");

  return (
    <DashboardShell bundle={bundle}>
      <ScheduleClient
        slots={scheduleData}
        registeredEventSlugs={bundle.registeredSlugs}
        defaultPersonalOnly={bundle.registeredSlugs.length > 0}
      />
    </DashboardShell>
  );
}
