import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ShieldAlert } from "lucide-react";
import {
  AdminDashboardClient,
  type AdminEventSummary,
  type AdminParticipantSummary,
  type AdminResultRow,
} from "@/components/admin/AdminDashboardClient";
import { asc, desc } from "drizzle-orm";
import { AdminMfaSetupCard } from "@/components/admin/AdminMfaSetupCard";
import type {
  AdminAuditEntry,
  AdminCollegeRow,
  AdminPerEventCount,
} from "@/components/admin/AdminP3OperationsPanel";
import { Badge, Card } from "@/components/ui";
import { formatInrFromPaise, formatIstTimestamp } from "@/config/pricing";
import { siteConfig } from "@/config/site";
import { eventsData, getEventStatus } from "@/data/events";
import { isDatabaseConfigured } from "@/db";
import { withRlsContext } from "@/db/rls";
import * as schema from "@/db/schema";
import { evaluateAdminAccess } from "@/lib/admin-guard";
import { getSessionUser, isAuthConfigured } from "@/lib/auth";
import {
  getRegistrationIdCapacityReport,
  type RegistrationIdCapacityReport,
} from "@/lib/participant-id";
import { canManageRoles, resolveAdminRlsContext } from "@/lib/rbac";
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
  if (authReady && !user) {
    redirect("/login?next=/admin");
  }
  const adminEval = evaluateAdminAccess(user, { allowPendingMfaSetup: true });
  const hasStaffRole = adminEval.ok;
  const mfaRequiredPending = hasStaffRole && !adminEval.user.mfaSatisfied;

  let metrics = {
    participants: 0,
    registrations: 0,
    colleges: 0,
    attendance: 0,
    publishedResults: 0,
    events: eventsData.length,
  };
  let participantsSummary: AdminParticipantSummary[] = [];
  let eventsSummary: AdminEventSummary[] = eventsData.map((ev) => ({
    slug: ev.slug,
    categorySlug: ev.categorySlug,
    title: ev.title,
    day: ev.day,
    timeDisplay: ev.timeDisplay ?? "TBA",
    venueName: ev.venue ?? "TCE Campus",
    registrationStatus: getEventStatus(ev),
    eventStatus: getEventStatus(ev),
    registrationOpen: true,
    isPublished: true,
    maxParticipants: null,
    prizeFirst: null,
    prizeSecond: null,
    prizeThird: null,
    prizeNotes: null,
    registrationClosesAt: null,
  }));
  let resultsSummary: AdminResultRow[] = [];
  let collegeRows: AdminCollegeRow[] = [];
  let auditEntries: AdminAuditEntry[] = [];
  let perEventCounts: AdminPerEventCount[] = [];
  let pointsConfigRows: Array<{ position: number; label: string; points: number }> = [
    { position: 1, label: "Winner (1st Place)", points: 10 },
    { position: 2, label: "Runner-up (2nd Place)", points: 7 },
    { position: 3, label: "Second Runner-up (3rd Place)", points: 5 },
    { position: 4, label: "Other / Special Mention", points: 2 },
  ];
  let paymentStats = {
    paid: 0,
    pending: 0,
    failed: 0,
    revenueDisplay: "₹0",
  };
  let idCapacityReport: RegistrationIdCapacityReport = {
    prefixes: [
      { prefix: "TB", issued: 0, capacity: 9000, utilizationPct: 0, warning: false },
      { prefix: "TG", issued: 0, capacity: 9000, utilizationPct: 0, warning: false },
      { prefix: "TU", issued: 0, capacity: 9000, utilizationPct: 0, warning: false },
    ],
    anyWarning: false,
    thresholdPct: 80,
  };

  if (authReady && hasStaffRole && !mfaRequiredPending) {
    const rlsCtx = resolveAdminRlsContext(adminEval.user);
    const [pRows, rRows, attRows, resRows, payRows, colRows, dbEvRows, evRegRows, auditRows, pcRows, capReport] =
      await withRlsContext(rlsCtx, (tx) =>
        Promise.all([
          tx.select().from(schema.participants),
          tx.select().from(schema.registrations),
          tx.select().from(schema.attendance),
          tx.select().from(schema.results),
          tx.select().from(schema.payments),
          tx.select().from(schema.colleges).orderBy(asc(schema.colleges.name)),
          tx.select().from(schema.events).orderBy(asc(schema.events.day), asc(schema.events.title)),
          tx.select().from(schema.eventRegistrations),
          tx.select().from(schema.auditLog).orderBy(desc(schema.auditLog.createdAt)).limit(50),
          tx.select().from(schema.pointsConfig).orderBy(asc(schema.pointsConfig.position)),
          getRegistrationIdCapacityReport(tx),
        ])
      );
    idCapacityReport = capReport;
    if (pcRows.length > 0) {
      pointsConfigRows = pcRows.map((t) => ({
        position: t.position,
        label: t.label,
        points: t.points,
      }));
    }

    const collegeSet = new Set(pRows.map((p) => p.collegeName));
    metrics = {
      participants: pRows.length,
      registrations: rRows.length,
      colleges: Math.max(collegeSet.size, colRows.length),
      attendance: attRows.length,
      publishedResults: resRows.filter((r) => r.published).length,
      events: dbEvRows.length || eventsData.length,
    };

    if (dbEvRows.length > 0) {
      eventsSummary = dbEvRows.map((ev) => ({
        slug: ev.slug,
        categorySlug: ev.categorySlug,
        title: ev.title,
        day: ev.day,
        timeDisplay: ev.timeDisplay ?? "TBA",
        venueName: ev.venueName ?? "TCE Campus",
        registrationStatus: ev.registrationStatus,
        eventStatus: ev.eventStatus,
        registrationOpen: ev.registrationOpen,
        isPublished: ev.isPublished,
        maxParticipants: ev.maxParticipants ?? null,
        prizeFirst: ev.prizeFirst ?? null,
        prizeSecond: ev.prizeSecond ?? null,
        prizeThird: ev.prizeThird ?? null,
        prizeNotes: ev.prizeNotes ?? null,
        registrationClosesAt: ev.registrationClosesAt?.toISOString() ?? null,
      }));
    }

    const dbEventTitleMap = new Map(dbEvRows.map((ev) => [ev.slug, ev.title]));
    const evRegByParticipant = new Map<number, Record<string, string>>();
    for (const row of evRegRows) {
      const existingMap = evRegByParticipant.get(row.participantId) ?? {};
      existingMap[row.eventSlug] = row.status;
      evRegByParticipant.set(row.participantId, existingMap);
    }

    const regByLeader = new Map(rRows.map((r) => [r.leaderParticipantId, r]));
    participantsSummary = pRows.map((p) => {
      const reg = regByLeader.get(p.id);
      const slugs = Array.from(
        new Set<string>([
          ...(reg?.selectedEventSlugs ?? []),
          ...Object.keys(evRegByParticipant.get(p.id) ?? {}),
        ])
      );
      return {
        id: p.id,
        participantCode: p.publicId || p.participantCode,
        fullName: p.fullName,
        phone: p.phone,
        email: p.email,
        collegeName: p.collegeName,
        department: p.department,
        entitlement: p.entitlement,
        status: reg?.status ?? "pending",
        eventSlugs: slugs,
        events: slugs.map(
          (s) => dbEventTitleMap.get(s) ?? eventsData.find((e) => e.slug === s)?.title ?? s
        ),
        participationBySlug: evRegByParticipant.get(p.id) ?? {},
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

    collegeRows = colRows.map((c) => ({
      id: c.id,
      name: c.name,
      city: c.city,
      status: c.status,
      active: c.active,
    }));

    auditEntries = auditRows.map((a) => ({
      id: a.id,
      actorEmail: a.actorEmail,
      action: a.action,
      entity: a.entity,
      entityId: a.entityId,
      createdAtIst: formatIstTimestamp(a.createdAt),
    }));

    const eventCountMap = new Map<string, number>();
    for (const r of evRegRows) {
      eventCountMap.set(r.eventSlug, (eventCountMap.get(r.eventSlug) ?? 0) + 1);
    }
    for (const r of rRows) {
      for (const s of r.selectedEventSlugs) {
        if (!evRegRows.some((er) => er.registrationId === r.id && er.eventSlug === s)) {
          eventCountMap.set(s, (eventCountMap.get(s) ?? 0) + 1);
        }
      }
    }
    perEventCounts = (dbEvRows.length > 0 ? dbEvRows : eventsData.map((e) => ({ slug: e.slug, title: e.title, isPublished: true }))).map(
      (ev) => ({
        slug: ev.slug,
        title: ev.title,
        count: eventCountMap.get(ev.slug) ?? 0,
        isPublished: ev.isPublished,
      })
    );

    const paidList = payRows.filter((p) => p.status === "paid" || p.status === "verified");
    const revenuePaise = paidList.reduce((acc, p) => acc + p.amountPaise, 0);
    paymentStats = {
      paid: paidList.length,
      pending: payRows.filter((p) => p.status === "pending").length,
      failed: payRows.filter((p) => p.status === "failed").length,
      revenueDisplay: formatInrFromPaise(revenuePaise),
    };
  }

  return (
    <main className="min-h-[75vh] bg-[var(--bg)] py-12 sm:py-16">
      <div className="mx-auto max-w-6xl space-y-8 px-4 sm:px-8">
        <div>
          <Badge tone="ink">Staff Console · RBAC</Badge>
          <h1 className="text-display-lg mt-4 text-[var(--text)]">
            {siteConfig.name} Organiser Admin
          </h1>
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
                <ShieldAlert className="mt-0.5 h-6 w-6 shrink-0 text-[var(--red)]" aria-hidden="true" />
                <div>
                  <h2 className="font-[family-name:var(--font-display)] text-xl font-extrabold text-[var(--text)]">
                    {adminEval.code === "NOT_ALLOWLISTED"
                      ? "Account Not on Admin Allowlist"
                      : "Staff Authorisation Required"}
                  </h2>
                  <p className="mt-1 text-sm text-[var(--text-muted)]">
                    {adminEval.code === "NOT_ALLOWLISTED"
                      ? adminEval.error
                      : `Access to participant management, QR gate scanners, and result publishing is restricted to allowlisted ${siteConfig.presentedBy} committee accounts with MFA enabled.`}
                  </p>
                </div>
              </div>
              <Link
                href="/login"
                className="inline-flex min-h-11 items-center rounded-[var(--radius-pill)] bg-[var(--blue)] px-5 py-2 text-sm font-bold text-[var(--cream)]"
              >
                Staff Sign In
              </Link>
            </div>
          </Card>
        ) : mfaRequiredPending ? (
          <AdminMfaSetupCard email={adminEval.user.email} />
        ) : (
          <div className="space-y-6">
            {idCapacityReport.anyWarning ? (
              <Card accentVar="var(--crimson)" className="border-[var(--rose)] bg-[var(--crimson-tint)] p-4">
                <p className="font-bold text-[var(--rose)]">
                  ID Prefix Capacity Alert (≥{idCapacityReport.thresholdPct}% of 9,000)
                </p>
                <p className="mt-1 text-xs text-[var(--ivory)]">
                  {idCapacityReport.prefixes
                    .filter((p) => p.warning)
                    .map((p) => `${p.prefix}: ${p.issued}/${p.capacity} (${p.utilizationPct}%)`)
                    .join(" · ")}
                </p>
              </Card>
            ) : null}
            <AdminDashboardClient
              metrics={metrics}
              participants={participantsSummary}
              events={eventsSummary}
              results={resultsSummary}
              colleges={collegeRows}
              auditEntries={auditEntries}
              perEventCounts={perEventCounts}
              paymentStats={paymentStats}
              pointsConfig={pointsConfigRows}
              isSuperAdmin={canManageRoles(user?.adminRoles)}
            />
          </div>
        )}
      </div>
    </main>
  );
}
