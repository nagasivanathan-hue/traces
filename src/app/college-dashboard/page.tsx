import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { eq, ilike } from "drizzle-orm";
import { ShieldAlert, Users } from "lucide-react";
import {
  CollegeDashboardClient,
  type CollegeParticipantRow,
} from "@/components/college/CollegeDashboardClient";
import { Badge, Card } from "@/components/ui";
import { siteConfig } from "@/config/site";
import { eventsData } from "@/data/events";
import { isDatabaseConfigured } from "@/db";
import { withRlsContext } from "@/db/rls";
import * as schema from "@/db/schema";
import { getSessionUser, isAuthConfigured } from "@/lib/auth";
import { hasAnyRole, resolveAdminRlsContext, resolveCoordinatorCollege } from "@/lib/rbac";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = {
  ...buildPageMetadata({
    title: "College Delegation Dashboard",
    description: `College coordinator delegation management portal for ${siteConfig.name} 2027.`,
    path: "/college-dashboard",
  }),
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function CollegeDashboardPage() {
  const authReady = isAuthConfigured() && isDatabaseConfigured();
  const user = authReady ? await getSessionUser() : null;
  if (!user) {
    redirect("/login?next=/college-dashboard");
  }
  const collegeScope = resolveCoordinatorCollege(user.adminRoles);
  const isAuthorized = Boolean(
    collegeScope || hasAnyRole(user.adminRoles, ["super_admin", "festival_admin"])
  );

  const displayCollege = collegeScope || siteConfig.college;

  const summary =
    authReady && isAuthorized && collegeScope
      ? await withRlsContext(resolveAdminRlsContext(user), async (tx) => {
          const [participants, dbEvents] = await Promise.all([
            tx
              .select()
              .from(schema.participants)
              .where(ilike(schema.participants.collegeName, collegeScope)),
            tx.select().from(schema.events),
          ]);
          const titleBySlug = new Map(dbEvents.map((ev) => [ev.slug, ev.title]));
          const collectedRows: CollegeParticipantRow[] = [];
          let eventEntries = 0;
          let attendanceCount = 0;

          for (const p of participants) {
            const [reg] = await tx
              .select()
              .from(schema.registrations)
              .where(eq(schema.registrations.leaderParticipantId, p.id));
            const att = await tx
              .select()
              .from(schema.attendance)
              .where(eq(schema.attendance.participantId, p.id));

            const slugs = reg?.selectedEventSlugs ?? [];
            eventEntries += slugs.length;
            attendanceCount += att.length;
            collectedRows.push({
              participantCode: p.publicId || p.participantCode,
              fullName: p.fullName,
              department: p.department,
              yearOfStudy: p.yearOfStudy,
              registrationStatus: reg?.status ?? "pending",
              registeredEvents: slugs.map(
                (s) => titleBySlug.get(s) ?? eventsData.find((e) => e.slug === s)?.title ?? s
              ),
              attendanceCount: att.length,
            });
          }
          return {
            rows: collectedRows,
            totalEventEntries: eventEntries,
            totalAttendance: attendanceCount,
          };
        })
      : { rows: [] as CollegeParticipantRow[], totalEventEntries: 0, totalAttendance: 0 };

  const { rows, totalEventEntries, totalAttendance } = summary;

  return (
    <main className="min-h-[75vh] bg-[var(--bg)] py-12 sm:py-16">
      <div className="mx-auto max-w-6xl space-y-8 px-4 sm:px-8">
        <div>
          <Badge tone="purple">Delegation Portal</Badge>
          <h1 className="text-display-lg mt-4 text-[var(--text)]">
            College Delegation Dashboard
          </h1>
          <p className="mt-2 text-base text-[var(--text-muted)]">
            Scoped view for authorized college coordinators to monitor participants, event
            attendance, and delegation exports.
          </p>
        </div>

        {!authReady ? (
          <Card accentVar="var(--crimson)" className="p-6">
            <div className="flex items-start gap-3">
              <ShieldAlert className="mt-0.5 h-6 w-6 shrink-0 text-[var(--red)]" aria-hidden="true" />
              <div>
                <h2 className="font-[family-name:var(--font-display)] text-xl font-extrabold text-[var(--text)]">
                  Database &amp; Auth Pending Provisioning
                </h2>
                <p className="mt-2 text-sm text-[var(--text-muted)]">
                  Provision Neon Postgres (`DATABASE_URL`) and configure coordinator roles to manage
                  college delegations securely.
                </p>
              </div>
            </div>
          </Card>
        ) : !isAuthorized ? (
          <Card accentVar="var(--crimson)" className="p-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="font-[family-name:var(--font-display)] text-xl font-extrabold text-[var(--text)]">
                  College Coordinator Authorisation Required
                </h2>
                <p className="mt-1 text-sm text-[var(--text-muted)]">
                  Sign in with a verified College Coordinator account. Each coordinator sees strictly
                  their own institution&apos;s participant roster.
                </p>
              </div>
              <Link
                href="/login"
                className="inline-flex min-h-11 items-center rounded-[var(--radius-pill)] bg-[var(--blue)] px-5 py-2 text-sm font-bold text-[var(--cream)]"
              >
                Sign In
              </Link>
            </div>
          </Card>
        ) : (
          <>
            <div className="grid gap-5 sm:grid-cols-4">
              <Card accentVar="var(--purple)" className="p-5 sm:col-span-2">
                <div className="flex items-center gap-2 text-[var(--blue-text)]">
                  <Users className="h-4 w-4" aria-hidden="true" />
                  <span className="font-[family-name:var(--font-mono)] text-xs font-bold uppercase">
                    Authorized Institution
                  </span>
                </div>
                <p className="mt-2 font-[family-name:var(--font-display)] text-xl font-extrabold text-[var(--text)]">
                  {displayCollege}
                </p>
              </Card>
              <Card accentVar="var(--magenta)" className="p-5">
                <p className="font-[family-name:var(--font-mono)] text-xs font-bold text-[var(--text-muted)] uppercase">
                  Participants
                </p>
                <p className="mt-2 font-[family-name:var(--font-display)] text-3xl font-extrabold text-[var(--text)]">
                  {rows.length}
                </p>
              </Card>
              <Card accentVar="var(--teal)" className="p-5">
                <p className="font-[family-name:var(--font-mono)] text-xs font-bold text-[var(--text-muted)] uppercase">
                  Event Entries / Scans
                </p>
                <p className="mt-2 font-[family-name:var(--font-display)] text-3xl font-extrabold text-[var(--text)]">
                  {totalEventEntries} / {totalAttendance}
                </p>
              </Card>
            </div>

            <CollegeDashboardClient collegeName={displayCollege} rows={rows} />
          </>
        )}
      </div>
    </main>
  );
}
