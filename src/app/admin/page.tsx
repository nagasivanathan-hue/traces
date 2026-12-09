import type { Metadata } from "next";
import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import {
  AdminDashboardClient,
  type AdminEventSummary,
  type AdminParticipantSummary,
  type AdminResultRow,
} from "@/components/admin/AdminDashboardClient";
import { AdminMfaSetupCard } from "@/components/admin/AdminMfaSetupCard";
import { Badge, Card } from "@/components/ui";
import { siteConfig } from "@/config/site";
import { eventsData, getEventStatus } from "@/data/events";
import { getDb, isDatabaseConfigured } from "@/db";
import * as schema from "@/db/schema";
import { evaluateAdminAccess } from "@/lib/admin-guard";
import { getSessionUser, isAuthConfigured } from "@/lib/auth";
import { canManageRoles } from "@/lib/rbac";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = {
  ...buildPageMetadata({
    title: "Organiser & Admin Console",
    description: `Role-based operations console for ${siteConfig.presentedBy} coordinators.`,
    path: "/admin",
  }),
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const authReady = isAuthConfigured() && isDatabaseConfigured();
  const user = authReady ? await getSessionUser() : null;
  const adminEval = evaluateAdminAccess(user, { allowPendingMfaSetup: true });
  const hasStaffRole = adminEval.ok;
  const mfaRequiredPending = hasStaffRole && !adminEval.user.mfaSatisfied;

  let metrics = {
    participants: 0,
    registrations: 0,
    colleges: 0,
    attendance: 0,
    publishedResults: 0,
  };
  let participantsSummary: AdminParticipantSummary[] = [];
  const eventsSummary: AdminEventSummary[] = eventsData.map((ev) => ({
    slug: ev.slug,
    title: ev.title,
    day: ev.day,
    timeDisplay: ev.timeDisplay ?? "TBA",
    venueName: ev.venue ?? "TCE Campus",
    registrationStatus: getEventStatus(ev),
    eventStatus: getEventStatus(ev),
  }));
  let resultsSummary: AdminResultRow[] = [];

  if (authReady && hasStaffRole && !mfaRequiredPending) {
    const db = getDb();
    const [pRows, rRows, attRows, resRows] = await Promise.all([
      db.select().from(schema.participants),
      db.select().from(schema.registrations),
      db.select().from(schema.attendance),
      db.select().from(schema.results),
    ]);

    const collegeSet = new Set(pRows.map((p) => p.collegeName));
    metrics = {
      participants: pRows.length,
      registrations: rRows.length,
      colleges: collegeSet.size,
      attendance: attRows.length,
      publishedResults: resRows.filter((r) => r.published).length,
    };

    const regByLeader = new Map(rRows.map((r) => [r.leaderParticipantId, r]));
    participantsSummary = pRows.map((p) => {
      const reg = regByLeader.get(p.id);
      return {
        participantCode: p.participantCode,
        fullName: p.fullName,
        email: p.email,
        collegeName: p.collegeName,
        department: p.department,
        status: reg?.status ?? "pending",
        events: (reg?.selectedEventSlugs ?? []).map(
          (s) => eventsData.find((e) => e.slug === s)?.title ?? s
        ),
      };
    });

    resultsSummary = resRows.map((r) => ({
      id: r.id,
      eventSlug: r.eventSlug,
      participantOrTeam: r.participantOrTeam,
      college: r.college,
      position: r.position,
      awardCategory: r.awardCategory,
      points: r.points,
      published: r.published,
    }));
  }

  return (
    <main className="min-h-[75vh] bg-[var(--ivory)] py-12 sm:py-16">
      <div className="mx-auto max-w-6xl space-y-8 px-4 sm:px-8">
        <div>
          <Badge tone="ink">Staff Console · RBAC</Badge>
          <h1 className="text-display-lg mt-4 text-[var(--ink)]">
            {siteConfig.name} Organiser Admin
          </h1>
        </div>

        {!authReady ? (
          <Card accentVar="var(--crimson)" className="p-6">
            <div className="flex items-start gap-3">
              <ShieldAlert className="mt-0.5 h-6 w-6 shrink-0 text-[var(--crimson)]" aria-hidden="true" />
              <div>
                <h2 className="font-[family-name:var(--font-display)] text-xl font-extrabold text-[var(--ink)]">
                  Database &amp; Auth Pending Provisioning
                </h2>
                <p className="mt-2 text-sm text-[var(--muted)]">
                  Configure Neon Postgres (`DATABASE_URL`) and `BETTER_AUTH_SECRET` in Vercel
                  environment variables to activate coordinator sign-in, participant search, event
                  lifecycle management, QR check-in scanning, and live results publishing.
                </p>
              </div>
            </div>
          </Card>
        ) : !adminEval.ok ? (
          <Card accentVar="var(--crimson)" className="p-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <ShieldAlert className="mt-0.5 h-6 w-6 shrink-0 text-[var(--crimson)]" aria-hidden="true" />
                <div>
                  <h2 className="font-[family-name:var(--font-display)] text-xl font-extrabold text-[var(--ink)]">
                    {adminEval.code === "NOT_ALLOWLISTED"
                      ? "Account Not on Admin Allowlist"
                      : "Staff Authorisation Required"}
                  </h2>
                  <p className="mt-1 text-sm text-[var(--muted)]">
                    {adminEval.code === "NOT_ALLOWLISTED"
                      ? adminEval.error
                      : `Access to participant management, QR gate scanners, and result publishing is restricted to allowlisted ${siteConfig.presentedBy} committee accounts with MFA enabled.`}
                  </p>
                </div>
              </div>
              <Link
                href="/login"
                className="inline-flex min-h-11 items-center rounded-[var(--radius-pill)] bg-[var(--blue)] px-5 py-2 text-sm font-bold text-[var(--ivory)]"
              >
                Staff Sign In
              </Link>
            </div>
          </Card>
        ) : mfaRequiredPending ? (
          <AdminMfaSetupCard email={adminEval.user.email} />
        ) : (
          <AdminDashboardClient
            metrics={metrics}
            participants={participantsSummary}
            events={eventsSummary}
            results={resultsSummary}
            isSuperAdmin={canManageRoles(user?.adminRoles)}
          />
        )}
      </div>
    </main>
  );
}
