import type { Metadata } from "next";
import { Award, CheckCircle2, Trophy } from "lucide-react";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { Badge, Card, EmptyState } from "@/components/ui";
import { requireParticipantBundleOrRedirect } from "@/lib/participant-session";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = {
  ...buildPageMetadata({
    title: "My Achievements",
    description: "Track your competition participation, awards, and certificates at TRACES 2027.",
    path: "/dashboard/achievements",
  }),
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function DashboardAchievementsPage() {
  const bundle = await requireParticipantBundleOrRedirect("/dashboard/achievements");

  return (
    <DashboardShell bundle={bundle}>
      <div className="space-y-6">
        <Card className="p-6">
          <div className="flex items-center gap-2 text-[var(--teal)]">
            <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
            <h2 className="font-[family-name:var(--font-display)] text-lg font-extrabold text-[var(--text)]">
              Participation &amp; Check-In Records ({bundle.attendance.length})
            </h2>
          </div>
          {bundle.attendance.length === 0 ? (
            <p className="mt-2 text-sm text-[var(--text-muted)]">
              Venue attendance records appear automatically once your QR pass is scanned at a competition.
            </p>
          ) : (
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
          )}
        </Card>

        {bundle.achievements.length === 0 ? (
          <EmptyState
            icon={<Trophy className="h-6 w-6" aria-hidden="true" />}
            title="No published awards yet"
            description="Official awards and recognition status will appear here once published by Shristhi Cultural Association administrators."
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {bundle.achievements.map((ach, idx) => (
              <Card key={idx} accentVar="var(--gold)" className="p-6">
                <div className="flex items-center justify-between gap-2">
                  <Badge tone="gold">
                    <Award className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{ach.awardCategory}</span>
                  </Badge>
                  <span className="font-[family-name:var(--font-mono)] text-xs font-bold text-[var(--blue-text)]">
                    Position #{ach.position}
                  </span>
                </div>
                <h3 className="mt-3 font-[family-name:var(--font-display)] text-xl font-extrabold text-[var(--text)]">
                  {ach.eventSlug}
                </h3>
                {ach.points > 0 ? (
                  <p className="mt-1 text-xs text-[var(--text-muted)]">
                    Points contributed: {ach.points}
                  </p>
                ) : null}
              </Card>
            ))}
          </div>
        )}
      </div>
    </DashboardShell>
  );
}
