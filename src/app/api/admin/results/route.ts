import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { asc, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { isDatabaseConfigured } from "@/db";
import { type RlsDb, withRlsContext } from "@/db/rls";
import * as schema from "@/db/schema";
import { requireAdminApiUser } from "@/lib/admin-guard";
import { recordAuditLog } from "@/lib/audit";
import { computeLeaderboardStandings, normalizeCollegeKey } from "@/lib/leaderboard";
import {
  canEnterResults,
  canPublishResults,
  hasAnyRole,
  resolveCoordinatorCategory,
} from "@/lib/rbac";

const resultSchema = z.object({
  eventSlug: z.string().trim().min(1),
  participantOrTeam: z.string().trim().min(2).max(160),
  college: z.string().trim().max(180).optional(),
  teamId: z.number().int().positive().optional(),
  position: z.number().int().min(1).max(10),
  awardCategory: z.enum([
    "Winner",
    "Runner-up",
    "Second Runner-up",
    "Special Mention",
    "Participation",
  ]),
  score: z.number().int().optional(),
  points: z.number().int().min(0).max(500).optional(),
  judgeRemarks: z.string().trim().max(500).optional(),
  publish: z.boolean().optional().default(false),
});

async function resolveOrCreateCollegeId(
  tx: RlsDb,
  rawCollegeName: string | null | undefined
): Promise<number | null> {
  const clean = rawCollegeName?.trim();
  if (!clean) return null;
  const key = normalizeCollegeKey(clean);

  const [allColleges, allAliases] = await Promise.all([
    tx.select().from(schema.colleges),
    tx.select().from(schema.collegeAliases),
  ]);

  const direct = allColleges.find(
    (c) =>
      normalizeCollegeKey(c.name) === key ||
      (c.canonicalName != null && normalizeCollegeKey(c.canonicalName) === key)
  );
  if (direct) return direct.id;

  const aliasMatch = allAliases.find((a) => normalizeCollegeKey(a.alias) === key);
  if (aliasMatch) return aliasMatch.collegeId;

  const [created] = await tx
    .insert(schema.colleges)
    .values({
      name: clean,
      canonicalName: clean,
      status: "approved",
      verified: false,
    })
    .returning({ id: schema.colleges.id });

  return created?.id ?? null;
}

async function computeSnapshotRanks(tx: RlsDb): Promise<schema.SnapshotRankEntry[]> {
  const [dbEvents, dbColleges, dbResults, dbLedger] = await Promise.all([
    tx.select().from(schema.events),
    tx
      .select({
        id: schema.colleges.id,
        name: schema.colleges.name,
        canonicalName: schema.colleges.canonicalName,
        logoUrl: schema.colleges.logoUrl,
      })
      .from(schema.colleges)
      .where(eq(schema.colleges.status, "approved")),
    tx
      .select()
      .from(schema.results)
      .where(eq(schema.results.published, true))
      .orderBy(asc(schema.results.position), asc(schema.results.id)),
    tx.select().from(schema.pointsLedger).orderBy(desc(schema.pointsLedger.id)),
  ]);

  const eventsBySlug = new Map(
    dbEvents.map((e) => [e.slug, { title: e.title, mode: e.mode, categorySlug: e.categorySlug }])
  );

  const standings = computeLeaderboardStandings({
    results: dbResults,
    ledgerEntries: dbLedger,
    colleges: dbColleges,
    eventsBySlug,
    participantCountsByCollegeId: new Map(),
  });

  return standings.map((s) => ({
    collegeKey: s.collegeKey,
    collegeName: s.college,
    rank: s.rank,
    totalPoints: s.points,
  }));
}

async function creditLedgerForPublishedResult(
  tx: RlsDb,
  params: {
    result: typeof schema.results.$inferSelect;
    actorUserId: string;
  }
): Promise<boolean> {
  const { result, actorUserId } = params;
  if (!result.collegeId || result.points <= 0) return false;

  const [ev] = await tx
    .select({ mode: schema.events.mode })
    .from(schema.events)
    .where(eq(schema.events.slug, result.eventSlug))
    .limit(1);

  const existingEntries = await tx
    .select()
    .from(schema.pointsLedger)
    .where(eq(schema.pointsLedger.collegeId, result.collegeId));

  const netForThisResult = existingEntries
    .filter((e) => e.resultId === result.id)
    .reduce((acc, e) => acc + e.pointsDelta, 0);
  if (netForThisResult > 0) {
    return false;
  }

  // Team events award points ONCE per college team, never per team member
  if (ev?.mode === "team") {
    const publishedTeamRows = await tx
      .select()
      .from(schema.results)
      .where(eq(schema.results.eventSlug, result.eventSlug));

    const alreadyAwardedSibling = publishedTeamRows.some(
      (sib) =>
        sib.id !== result.id &&
        sib.published &&
        sib.collegeId === result.collegeId &&
        ((result.teamId != null && sib.teamId === result.teamId) || sib.position === result.position)
    );
    if (alreadyAwardedSibling) {
      return false;
    }
  }

  await tx.insert(schema.pointsLedger).values({
    resultId: result.id,
    collegeId: result.collegeId,
    eventSlug: result.eventSlug,
    pointsDelta: result.points,
    reason: `Published ${result.awardCategory} (#${result.position}) — ${result.participantOrTeam}`,
    awardedByUserId: actorUserId,
  });

  return true;
}

export async function GET() {
  const gate = await requireAdminApiUser({ permissionCheck: canEnterResults });
  if ("response" in gate) return gate.response;
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "Database not configured." }, { status: 503 });
  }

  const data = await withRlsContext(
    { role: "super_admin", userId: gate.user.id },
    async (tx) => {
      const [results, ledger, tiers] = await Promise.all([
        tx.select().from(schema.results).orderBy(desc(schema.results.id)),
        tx.select().from(schema.pointsLedger).orderBy(desc(schema.pointsLedger.id)).limit(80),
        tx.select().from(schema.pointsConfig).orderBy(asc(schema.pointsConfig.position)),
      ]);
      return { results, ledger, tiers };
    }
  );

  return NextResponse.json(data);
}

export async function POST(request: Request) {
  const gate = await requireAdminApiUser({ permissionCheck: canEnterResults });
  if ("response" in gate) return gate.response;
  const user = gate.user;
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "Database not configured." }, { status: 503 });
  }

  const body = await request.json().catch(() => null);
  const parsed = resultSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid result payload." }, { status: 400 });
  }

  if (parsed.data.publish && !canPublishResults(user.adminRoles)) {
    return NextResponse.json(
      { error: "Only Festival Admin or Super Admin can publish results publicly." },
      { status: 403 }
    );
  }

  const isSuperOrFestival = hasAnyRole(user.adminRoles, ["super_admin", "festival_admin"]);
  const rlsRole = isSuperOrFestival
    ? "super_admin"
    : hasAnyRole(user.adminRoles, ["judge"])
      ? "judge"
      : "coordinator";

  const outcome = await withRlsContext(
    {
      role: rlsRole,
      userId: user.id,
      categorySlug: resolveCoordinatorCategory(user.adminRoles),
    },
    async (tx) => {
      const prevSnapshot = parsed.data.publish ? await computeSnapshotRanks(tx) : [];

      let resolvedPoints = parsed.data.points;
      if (resolvedPoints == null) {
        const tierKey = parsed.data.position <= 3 ? parsed.data.position : 4;
        const [tier] = await tx
          .select()
          .from(schema.pointsConfig)
          .where(eq(schema.pointsConfig.position, tierKey))
          .limit(1);
        resolvedPoints = tier?.points ?? (parsed.data.position === 1 ? 10 : parsed.data.position === 2 ? 7 : parsed.data.position === 3 ? 5 : 2);
      }

      const collegeId = await resolveOrCreateCollegeId(tx, parsed.data.college);

      const [inserted] = await tx
        .insert(schema.results)
        .values({
          eventSlug: parsed.data.eventSlug,
          collegeId,
          teamId: parsed.data.teamId ?? null,
          participantOrTeam: parsed.data.participantOrTeam,
          college: parsed.data.college || null,
          position: parsed.data.position,
          awardCategory: parsed.data.awardCategory,
          score: parsed.data.score ?? null,
          points: resolvedPoints,
          judgeRemarks: parsed.data.judgeRemarks || null,
          published: Boolean(parsed.data.publish),
          publishedAt: parsed.data.publish ? new Date() : null,
        })
        .returning();

      let ledgerCredited = false;
      if (inserted && parsed.data.publish) {
        ledgerCredited = await creditLedgerForPublishedResult(tx, {
          result: inserted,
          actorUserId: user.id,
        });
        const nextSnapshot = await computeSnapshotRanks(tx);
        await tx.insert(schema.leaderboardSnapshots).values({
          previousRanksJson: prevSnapshot,
          currentRanksJson: nextSnapshot,
          reason: `publish:${parsed.data.eventSlug}`,
          triggeredByUserId: user.id,
        });
      }

      return { inserted, ledgerCredited, resolvedPoints };
    }
  );

  await recordAuditLog({
    actorUserId: user.id,
    actorEmail: user.email,
    action: parsed.data.publish ? "result_published" : "result_drafted",
    entity: "results",
    entityId: String(outcome.inserted?.id ?? parsed.data.eventSlug),
    after: {
      ...parsed.data,
      points: outcome.resolvedPoints,
      ledgerCredited: outcome.ledgerCredited,
    },
  });

  if (parsed.data.publish) {
    revalidatePath("/leaderboard");
    revalidatePath("/results");
    revalidatePath("/");
  }

  return NextResponse.json(
    { result: outcome.inserted, ledgerCredited: outcome.ledgerCredited },
    { status: 201 }
  );
}

export async function PATCH(request: Request) {
  const gate = await requireAdminApiUser({ permissionCheck: canPublishResults });
  if ("response" in gate) return gate.response;
  const user = gate.user;
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "Database not configured." }, { status: 503 });
  }

  const body = (await request.json().catch(() => null)) as { id?: number; published?: boolean } | null;
  if (!body?.id || typeof body.published !== "boolean") {
    return NextResponse.json({ error: "Result id and published boolean required." }, { status: 400 });
  }

  const outcome = await withRlsContext(
    { role: "super_admin", userId: user.id },
    async (tx) => {
      const [before] = await tx
        .select()
        .from(schema.results)
        .where(eq(schema.results.id, body.id!));
      if (!before) return null;

      const prevSnapshot = await computeSnapshotRanks(tx);

      const resolvedCollegeId =
        before.collegeId ?? (await resolveOrCreateCollegeId(tx, before.college));

      const [updated] = await tx
        .update(schema.results)
        .set({
          collegeId: resolvedCollegeId,
          published: body.published,
          publishedAt: body.published ? new Date() : null,
        })
        .where(eq(schema.results.id, body.id!))
        .returning();

      let ledgerAction: "credited" | "reversed" | "none" = "none";

      if (updated && body.published && !before.published) {
        const credited = await creditLedgerForPublishedResult(tx, {
          result: updated,
          actorUserId: user.id,
        });
        if (credited) ledgerAction = "credited";
      } else if (updated && !body.published && before.published && resolvedCollegeId != null) {
        // Append-only reversal (never UPDATE/DELETE points_ledger)
        const existingEntries = await tx
          .select()
          .from(schema.pointsLedger)
          .where(eq(schema.pointsLedger.resultId, updated.id))
          .orderBy(desc(schema.pointsLedger.id));

        const netDelta = existingEntries.reduce((sum, e) => sum + e.pointsDelta, 0);
        const latestPositive = existingEntries.find((e) => e.pointsDelta > 0);
        if (netDelta > 0) {
          await tx.insert(schema.pointsLedger).values({
            resultId: updated.id,
            collegeId: resolvedCollegeId,
            eventSlug: updated.eventSlug,
            pointsDelta: -netDelta,
            reason: `Reversal: unpublished ${updated.awardCategory} (#${updated.position})`,
            reversesLedgerId: latestPositive?.id ?? null,
            awardedByUserId: user.id,
          });
          ledgerAction = "reversed";
        }
      }

      if (updated && body.published !== before.published) {
        const nextSnapshot = await computeSnapshotRanks(tx);
        await tx.insert(schema.leaderboardSnapshots).values({
          previousRanksJson: prevSnapshot,
          currentRanksJson: nextSnapshot,
          reason: `${body.published ? "publish" : "unpublish"}:${updated.eventSlug}`,
          triggeredByUserId: user.id,
        });
      }

      return { before, updated, ledgerAction };
    }
  );

  if (!outcome) {
    return NextResponse.json({ error: "Result not found." }, { status: 404 });
  }

  await recordAuditLog({
    actorUserId: user.id,
    actorEmail: user.email,
    action: body.published ? "result_published" : "result_unpublished",
    entity: "results",
    entityId: String(body.id),
    before: { published: outcome.before.published },
    after: { published: body.published, ledgerAction: outcome.ledgerAction },
  });

  revalidatePath("/leaderboard");
  revalidatePath("/results");
  revalidatePath("/");

  return NextResponse.json({
    result: outcome.updated,
    ledgerAction: outcome.ledgerAction,
  });
}
