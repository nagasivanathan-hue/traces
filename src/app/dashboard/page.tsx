import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Calendar, CheckCircle2, MapPin, QrCode, Trophy } from "lucide-react";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { Badge, Card } from "@/components/ui";
import { eventsData } from "@/data/events";
import { requireParticipantBundleOrRedirect } from "@/lib/participant-session";
import { buildPageMetadata } from "@/lib/seo";
import { analyzeScheduleConflicts } from "@/lib/shortlist";

export const metadata: Metadata = {
  ...buildPageMetadata({
    title: "Participant Dashboard",
    description:
      "View your TRACES 2027 registration status, competitions, timetable, and view-only verification pass.",
    path: "/dashboard",
  }),
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function DashboardOverviewPage() {
  const bundle = await requireParticipantBundleOrRedirect("/dashboard");
  const registeredEvents = eventsData.filter((e) =>
    bundle.registeredSlugs.includes(e.slug)
  );
  const conflictReport = analyzeScheduleConflicts(registeredEvents, 15);

  return (
    <DashboardShell bundle={bundle}>
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
        <Card accentVar="var(--magenta)" className="p-5">
          <p className="font-[family-name:var(--font-mono)] text-xs font-bold text-[var(--text-muted)] uppercase">
            Payment Status
          </p>
          <p className="mt-2 font-[family-name:var(--font-display)] text-2xl font-extrabold text-[var(--text)] uppercase">
            {bundle.registrationStatus}
          </p>
          {bundle.participant ? (
            <p className="mt-1 text-xs font-semibold text-[var(--text-muted)]">
              {bundle.participant.packageLabel}
            </p>
          ) : null}
        </Card>
        <Card accentVar="var(--blue)" className="p-5">
          <p className="font-[family-name:var(--font-mono)] text-xs font-bold text-[var(--text-muted)] uppercase">
            Total Events
          </p>
          <p className="mt-2 font-[family-name:var(--font-display)] text-3xl font-extrabold text-[var(--text)]">
            {bundle.counters.totalEvents}
          </p>
        </Card>
        <Card accentVar="var(--teal)" className="p-5">
          <p className="font-[family-name:var(--font-mono)] text-xs font-bold text-[var(--text-muted)] uppercase">
            Completed
          </p>
          <p className="mt-2 font-[family-name:var(--font-display)] text-3xl font-extrabold text-[var(--aqua)]">
            {bundle.counters.completedEvents}
          </p>
        </Card>
        <Card accentVar="var(--purple)" className="p-5">
          <p className="font-[family-name:var(--font-mono)] text-xs font-bold text-[var(--text-muted)] uppercase">
            Remaining
          </p>
          <p className="mt-2 font-[family-name:var(--font-display)] text-3xl font-extrabold text-[var(--text)]">
            {bundle.counters.remainingEvents}
          </p>
        </Card>
        <Card accentVar="var(--gold)" className="p-5">
          <p className="font-[family-name:var(--font-mono)] text-xs font-bold text-[var(--text-muted)] uppercase">
            Published Awards
          </p>
          <p className="mt-2 font-[family-name:var(--font-display)] text-3xl font-extrabold text-[var(--text)]">
            {bundle.achievements.length}
          </p>
        </Card>
      </div>

      {conflictReport.conflicts.length > 0 ? (
        <Card accentVar="var(--crimson)" className="p-5">
          <p className="font-bold text-[var(--red)]">
            Schedule Notices ({conflictReport.conflicts.length})
          </p>
          <ul className="mt-2 list-disc pl-5 text-sm text-[var(--text)]">
            {conflictReport.conflicts.map((c) => (
              <li key={`${c.a.slug}-${c.b.slug}`}>{c.message}</li>
            ))}
          </ul>
        </Card>
      ) : null}

      <Card className="space-y-4 p-6">
        <h2 className="font-[family-name:var(--font-display)] text-xl font-extrabold text-[var(--text)]">
          Registered Competitions &amp; Live Completion Status
        </h2>
        {bundle.eventStatuses.length === 0 ? (
          <p className="text-sm text-[var(--text-muted)]">
            No registered competitions found for this account yet.
          </p>
        ) : (
          <div className="space-y-3">
            {bundle.eventStatuses.map((ev) => (
              <div
                key={ev.slug}
                className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-md)] border border-[var(--border-strong)]/12 bg-[var(--bg-alt)] p-4"
              >
                <div>
                  <p className="font-bold text-[var(--text)]">{ev.title}</p>
                  <p className="mt-1 flex flex-wrap items-center gap-3 text-xs text-[var(--text-muted)]">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                      {ev.dateDisplay} · {ev.timeDisplay}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                      {ev.venueName}
                    </span>
                  </p>
                </div>
                <div className="flex flex-wrap gap-2 text-xs">
                  <Badge tone="paper">Reg: {ev.registrationStatus}</Badge>
                  <Badge tone="blue">Stage: {ev.participationStatus.replace(/_/g, " ")}</Badge>
                  <Badge tone={ev.completionStatus === "Completed" ? "teal" : "gold"}>
                    {ev.completionStatus}
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      <div className="grid gap-5 md:grid-cols-3">
        <Card className="p-6">
          <div className="flex items-center gap-2 text-[var(--blue-text)]">
            <QrCode className="h-5 w-5" aria-hidden="true" />
            <h2 className="font-[family-name:var(--font-display)] text-lg font-extrabold text-[var(--text)]">
              View-Only Verification Pass
            </h2>
          </div>
          <p className="mt-2 text-sm text-[var(--text-muted)]">
            Display your tamper-proof QR verification pass for venue check-in. File downloads are
            restricted to festival administrators.
          </p>
          <Link
            href="/dashboard/pass"
            className="mt-4 inline-flex items-center gap-1 text-sm font-bold text-[var(--blue-text)] hover:underline"
          >
            <span>Open Pass</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </Card>

        <Card className="p-6">
          <div className="flex items-center gap-2 text-[var(--magenta-text)]">
            <Calendar className="h-5 w-5" aria-hidden="true" />
            <h2 className="font-[family-name:var(--font-display)] text-lg font-extrabold text-[var(--text)]">
              Personal Schedule
            </h2>
          </div>
          <p className="mt-2 text-sm text-[var(--text-muted)]">
            Day 1 &amp; Day 2 timeline filtered to your competitions with live clash checking.
          </p>
          <Link
            href="/dashboard/schedule"
            className="mt-4 inline-flex items-center gap-1 text-sm font-bold text-[var(--blue-text)] hover:underline"
          >
            <span>Open Schedule</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </Card>

        <Card className="p-6">
          <div className="flex items-center gap-2 text-[var(--gold)]">
            <Trophy className="h-5 w-5" aria-hidden="true" />
            <h2 className="font-[family-name:var(--font-display)] text-lg font-extrabold text-[var(--text)]">
              Achievements &amp; Attendance
            </h2>
          </div>
          <p className="mt-2 text-sm text-[var(--text-muted)]">
            Track venue check-in status and published awards from judges.
          </p>
          <Link
            href="/dashboard/achievements"
            className="mt-4 inline-flex items-center gap-1 text-sm font-bold text-[var(--blue-text)] hover:underline"
          >
            <span>View Achievements</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </Card>
      </div>

      {bundle.attendance.length > 0 ? (
        <Card className="p-6">
          <div className="flex items-center gap-2 text-[var(--teal)]">
            <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
            <h2 className="font-[family-name:var(--font-display)] text-lg font-extrabold text-[var(--text)]">
              Recent Attendance Scans
            </h2>
          </div>
          <ul className="mt-3 space-y-2 text-sm">
            {bundle.attendance.map((a, idx) => (
              <li
                key={idx}
                className="flex items-center justify-between rounded-[var(--radius-sm)] bg-[var(--bg-alt)] px-3 py-2"
              >
                <span className="font-semibold text-[var(--text)]">
                  {a.eventSlug ?? a.checkType}
                </span>
                <Badge tone="teal">{a.status}</Badge>
              </li>
            ))}
          </ul>
        </Card>
      ) : null}
    </DashboardShell>
  );
}
