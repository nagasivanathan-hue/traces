import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Users } from "lucide-react";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { Badge, Card, EmptyState } from "@/components/ui";
import { eventsData } from "@/data/events";
import { requireParticipantBundleOrRedirect } from "@/lib/participant-session";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = {
  ...buildPageMetadata({
    title: "My Registered Events",
    description: "View your registered competitions and team details for TRACES 2027.",
    path: "/dashboard/events",
  }),
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function DashboardEventsPage() {
  const bundle = await requireParticipantBundleOrRedirect("/dashboard/events");
  const registered = eventsData.filter((e) => bundle.registeredSlugs.includes(e.slug));

  return (
    <DashboardShell bundle={bundle}>
      {registered.length === 0 ? (
        <EmptyState
          title="No registered events found"
          description="Register via the official TRACES 2027 registration portal to see your competitions and team members here."
          action={
            <Link
              href="/events"
              className="inline-flex min-h-11 items-center gap-1.5 rounded-[var(--radius-pill)] bg-[var(--blue)] px-5 py-2 text-sm font-semibold text-[var(--cream)]"
            >
              <span>Browse 22 Competitions</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          }
        />
      ) : (
        <div className="space-y-6">
          <div className="grid gap-5 md:grid-cols-2">
            {registered.map((ev) => (
              <Card key={ev.slug} className="p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Badge tone="ink">Day {ev.day}</Badge>
                  <Badge tone="teal">{bundle.registrationStatus}</Badge>
                </div>
                <h2 className="mt-3 font-[family-name:var(--font-display)] text-xl font-extrabold text-[var(--text)]">
                  {ev.title}
                </h2>
                <p className="mt-1 text-sm text-[var(--text-muted)]">
                  {ev.timeDisplay ?? "Time TBA"} · {ev.venue ?? "TCE Campus"}
                </p>
                <Link
                  href={`/events/${ev.slug}`}
                  className="mt-4 inline-flex items-center gap-1 text-sm font-bold text-[var(--blue-text)] hover:underline"
                >
                  <span>Event Rules &amp; Details</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </Card>
            ))}
          </div>

          {bundle.teamMembers.length > 0 ? (
            <Card className="p-6">
              <div className="flex items-center gap-2 text-[var(--blue-text)]">
                <Users className="h-5 w-5" aria-hidden="true" />
                <h2 className="font-[family-name:var(--font-display)] text-lg font-extrabold text-[var(--text)]">
                  Team Roster {bundle.teamName ? `· ${bundle.teamName}` : ""}
                </h2>
              </div>
              <ul className="mt-3 space-y-2 text-sm">
                {bundle.teamMembers.map((m, idx) => (
                  <li key={idx} className="rounded-[var(--radius-sm)] bg-[var(--bg-alt)] px-3 py-2">
                    <strong>{m.fullName}</strong>
                    {m.collegeName ? ` — ${m.collegeName}` : ""}
                  </li>
                ))}
              </ul>
            </Card>
          ) : null}
        </div>
      )}
    </DashboardShell>
  );
}
