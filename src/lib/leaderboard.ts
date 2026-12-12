import { asc, desc, eq } from "drizzle-orm";
import { formatIstTimestamp } from "@/config/pricing";
import { eventsData } from "@/data/events";
import { resultsData } from "@/data/results";
import { isDatabaseConfigured } from "@/db";
import { withRlsContext } from "@/db/rls";
import * as schema from "@/db/schema";

export interface CollegeHistoryEntry {
  id: string;
  eventSlug: string;
  eventTitle: string;
  pointsDelta: number;
  reason: string;
  createdAtIst: string;
  reversesLedgerId: number | null;
}

export interface RankedCollegeStanding {
  collegeKey: string;
  collegeId: number | null;
  college: string;
  logoUrl: string | null;
  rank: number;
  rankDisplay: string;
  isTied: boolean;
  rankDelta: number | null; // positive = moved up, negative = moved down, 0 = unchanged, null = NEW
  points: number;
  participantCount: number;
  achievementsCount: number;
  gold: number;
  silver: number;
  bronze: number;
  otherAwards: number;
  history: CollegeHistoryEntry[];
}

export interface PublishedEventResultGroup {
  eventSlug: string;
  eventTitle: string;
  categorySlug: string;
  mode: string;
  winners: Array<{
    id: number | string;
    position: number;
    awardCategory: string;
    participantOrTeam: string;
    college: string | null;
    points: number;
    judgeRemarks: string | null;
  }>;
}

export interface LeaderboardComputationInput {
  results: Array<{
    id: number;
    eventSlug: string;
    collegeId: number | null;
    teamId: number | null;
    college: string | null;
    position: number;
    awardCategory: string;
    participantOrTeam: string;
    points: number;
    published: boolean;
    publishedAt: Date | null;
  }>;
  ledgerEntries: Array<{
    id: number;
    resultId: number | null;
    collegeId: number;
    eventSlug: string;
    pointsDelta: number;
    reason: string;
    reversesLedgerId: number | null;
    createdAt: Date;
  }>;
  colleges: Array<{
    id: number;
    name: string;
    canonicalName: string | null;
    logoUrl: string | null;
  }>;
  eventsBySlug: Map<string, { title: string; mode: string; categorySlug: string }>;
  participantCountsByCollegeId: Map<number, number>;
  previousRanksByCollegeKey?: Map<string, number>;
}

export function normalizeCollegeKey(name: string): string {
  return name.trim().replace(/\s+/g, " ").toLowerCase();
}

function areStatsTied(
  a: Pick<RankedCollegeStanding, "points" | "gold" | "silver" | "bronze">,
  b: Pick<RankedCollegeStanding, "points" | "gold" | "silver" | "bronze">
): boolean {
  return (
    a.points === b.points &&
    a.gold === b.gold &&
    a.silver === b.silver &&
    a.bronze === b.bronze
  );
}

/**
 * Pure deterministic leaderboard & tie-break calculator:
 * - Only counts published results
 * - Team events award points ONCE per college team, never multiplied per member
 * - Computes net points from append-only points_ledger when linked, falling back to result points
 * - Tie-break order: points -> 1st -> 2nd -> 3rd -> shared rank ("T-3")
 */
export function computeLeaderboardStandings(
  input: LeaderboardComputationInput
): RankedCollegeStanding[] {
  const collegeById = new Map<number, (typeof input.colleges)[number]>();
  const collegeByKey = new Map<string, (typeof input.colleges)[number]>();
  for (const c of input.colleges) {
    collegeById.set(c.id, c);
    collegeByKey.set(normalizeCollegeKey(c.canonicalName || c.name), c);
    collegeByKey.set(normalizeCollegeKey(c.name), c);
  }

  // Sum net points per resultId from append-only points_ledger
  const netLedgerByResultId = new Map<number, number>();
  const ledgerByCollegeId = new Map<number, typeof input.ledgerEntries>();
  for (const entry of input.ledgerEntries) {
    if (entry.resultId != null) {
      netLedgerByResultId.set(
        entry.resultId,
        (netLedgerByResultId.get(entry.resultId) ?? 0) + entry.pointsDelta
      );
    }
    const list = ledgerByCollegeId.get(entry.collegeId) ?? [];
    list.push(entry);
    ledgerByCollegeId.set(entry.collegeId, list);
  }

  type Bucket = {
    collegeKey: string;
    collegeId: number | null;
    college: string;
    logoUrl: string | null;
    points: number;
    participantCount: number;
    achievementsCount: number;
    gold: number;
    silver: number;
    bronze: number;
    otherAwards: number;
    history: CollegeHistoryEntry[];
  };

  const buckets = new Map<string, Bucket>();
  // Team deduplication: ensures team events never award points per team member
  const awardedTeamKeys = new Set<string>();

  for (const r of input.results) {
    if (!r.published) continue;
    const matchedCollege =
      (r.collegeId != null ? collegeById.get(r.collegeId) : undefined) ??
      (r.college ? collegeByKey.get(normalizeCollegeKey(r.college)) : undefined);
    const displayName = matchedCollege?.canonicalName || matchedCollege?.name || r.college?.trim();
    if (!displayName) continue;

    const collegeKey = matchedCollege
      ? `id:${matchedCollege.id}`
      : `name:${normalizeCollegeKey(displayName)}`;
    const ev = input.eventsBySlug.get(r.eventSlug);

    if (ev?.mode === "team") {
      const teamAwardKey = r.teamId
        ? `${collegeKey}::${r.eventSlug}::team:${r.teamId}`
        : `${collegeKey}::${r.eventSlug}::pos:${r.position}`;
      if (awardedTeamKeys.has(teamAwardKey)) {
        continue;
      }
      awardedTeamKeys.add(teamAwardKey);
    }

    const ledgerPoints = netLedgerByResultId.has(r.id)
      ? Math.max(0, netLedgerByResultId.get(r.id) ?? 0)
      : r.points;

    let bucket = buckets.get(collegeKey);
    if (!bucket) {
      bucket = {
        collegeKey,
        collegeId: matchedCollege?.id ?? r.collegeId ?? null,
        college: displayName,
        logoUrl: matchedCollege?.logoUrl ?? null,
        points: 0,
        participantCount:
          matchedCollege != null
            ? (input.participantCountsByCollegeId.get(matchedCollege.id) ?? 0)
            : 0,
        achievementsCount: 0,
        gold: 0,
        silver: 0,
        bronze: 0,
        otherAwards: 0,
        history: [],
      };
      buckets.set(collegeKey, bucket);
    }

    bucket.points += ledgerPoints;
    bucket.achievementsCount += 1;
    if (r.position === 1) bucket.gold += 1;
    else if (r.position === 2) bucket.silver += 1;
    else if (r.position === 3) bucket.bronze += 1;
    else bucket.otherAwards += 1;

    // Include synthetic result award entry if ledger doesn't yet have rows for this college
    const hasLinkedLedger =
      bucket.collegeId != null &&
      (ledgerByCollegeId.get(bucket.collegeId) ?? []).some((le) => le.resultId === r.id);
    if (!hasLinkedLedger) {
      bucket.history.push({
        id: `res-${r.id}`,
        eventSlug: r.eventSlug,
        eventTitle: ev?.title ?? r.eventSlug,
        pointsDelta: ledgerPoints,
        reason: `${r.awardCategory} (#${r.position}) — ${r.participantOrTeam}`,
        createdAtIst: r.publishedAt ? formatIstTimestamp(r.publishedAt) : "Published",
        reversesLedgerId: null,
      });
    }
  }

  // Attach append-only ledger history for each ranked college
  for (const bucket of buckets.values()) {
    if (bucket.collegeId == null) continue;
    const rows = ledgerByCollegeId.get(bucket.collegeId) ?? [];
    for (const le of rows) {
      const evTitle = input.eventsBySlug.get(le.eventSlug)?.title ?? le.eventSlug;
      bucket.history.push({
        id: `ledger-${le.id}`,
        eventSlug: le.eventSlug,
        eventTitle: evTitle,
        pointsDelta: le.pointsDelta,
        reason: le.reason,
        createdAtIst: formatIstTimestamp(le.createdAt),
        reversesLedgerId: le.reversesLedgerId,
      });
    }
    bucket.history.sort((a, b) => {
      const aNum = Number(a.id.replace(/^\D+/, "")) || 0;
      const bNum = Number(b.id.replace(/^\D+/, "")) || 0;
      if (aNum !== bNum) return bNum - aNum;
      return b.id.localeCompare(a.id);
    });
  }

  const sorted = Array.from(buckets.values()).sort(
    (a, b) =>
      b.points - a.points ||
      b.gold - a.gold ||
      b.silver - a.silver ||
      b.bronze - a.bronze ||
      a.college.localeCompare(b.college)
  );

  const prevMap = input.previousRanksByCollegeKey ?? new Map<string, number>();
  const ranked: RankedCollegeStanding[] = [];

  for (let i = 0; i < sorted.length; ) {
    let j = i + 1;
    while (j < sorted.length && areStatsTied(sorted[i]!, sorted[j]!)) {
      j += 1;
    }
    const groupRank = i + 1;
    const isTied = j - i > 1;
    const rankDisplay = isTied ? `T-${groupRank}` : String(groupRank);

    for (let k = i; k < j; k += 1) {
      const row = sorted[k]!;
      const prevRank =
        prevMap.get(row.collegeKey) ??
        prevMap.get(normalizeCollegeKey(row.college)) ??
        null;
      const rankDelta = prevRank == null ? null : prevRank - groupRank;

      ranked.push({
        ...row,
        rank: groupRank,
        rankDisplay,
        isTied,
        rankDelta,
      });
    }

    i = j;
  }

  return ranked;
}

export interface LeaderboardPagePayload {
  standings: RankedCollegeStanding[];
  publishedEventGroups: PublishedEventResultGroup[];
  lastPublishedAtIst: string | null;
}

export async function loadLeaderboardPayload(): Promise<LeaderboardPagePayload> {
  const eventsBySlug = new Map<string, { title: string; mode: string; categorySlug: string }>(
    eventsData.map((ev) => [
      ev.slug,
      { title: ev.title, mode: ev.mode, categorySlug: ev.categorySlug },
    ])
  );

  if (!isDatabaseConfigured()) {
    return buildFallbackPayload(eventsBySlug);
  }

  try {
    return await withRlsContext({ role: "anon" }, async (tx, client) => {
      const [dbEvents, dbColleges, dbResults, dbLedger, latestSnapshotRows, countQuery] =
        await Promise.all([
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
          tx
            .select()
            .from(schema.pointsLedger)
            .orderBy(desc(schema.pointsLedger.id)),
          tx
            .select()
            .from(schema.leaderboardSnapshots)
            .orderBy(desc(schema.leaderboardSnapshots.id))
            .limit(1),
          client
            .query<{ college_id: number; participant_count: string }>(
              "SELECT college_id, participant_count::text FROM public.get_college_participant_counts()"
            )
            .catch(() => ({ rows: [] })),
        ]);

      for (const ev of dbEvents) {
        eventsBySlug.set(ev.slug, {
          title: ev.title,
          mode: ev.mode,
          categorySlug: ev.categorySlug,
        });
      }

      const countsMap = new Map<number, number>();
      for (const row of countQuery.rows) {
        countsMap.set(Number(row.college_id), Number(row.participant_count) || 0);
      }

      const prevRanksMap = new Map<string, number>();
      const latestSnapshot = latestSnapshotRows[0];
      if (latestSnapshot?.previousRanksJson) {
        for (const item of latestSnapshot.previousRanksJson) {
          prevRanksMap.set(item.collegeKey, item.rank);
          prevRanksMap.set(normalizeCollegeKey(item.collegeName), item.rank);
        }
      }

      const standings = computeLeaderboardStandings({
        results: dbResults,
        ledgerEntries: dbLedger,
        colleges: dbColleges,
        eventsBySlug,
        participantCountsByCollegeId: countsMap,
        previousRanksByCollegeKey: prevRanksMap,
      });

      const groupMap = new Map<string, PublishedEventResultGroup>();
      for (const r of dbResults) {
        const meta = eventsBySlug.get(r.eventSlug);
        let grp = groupMap.get(r.eventSlug);
        if (!grp) {
          grp = {
            eventSlug: r.eventSlug,
            eventTitle: meta?.title ?? r.eventSlug,
            categorySlug: meta?.categorySlug ?? "other-competitions",
            mode: meta?.mode ?? "solo",
            winners: [],
          };
          groupMap.set(r.eventSlug, grp);
        }
        grp.winners.push({
          id: r.id,
          position: r.position,
          awardCategory: r.awardCategory,
          participantOrTeam: r.participantOrTeam,
          college: r.college,
          points: r.points,
          judgeRemarks: r.judgeRemarks,
        });
      }

      const latestDate = dbResults
        .map((r) => r.publishedAt?.getTime() ?? 0)
        .reduce((a, b) => Math.max(a, b), 0);

      return {
        standings,
        publishedEventGroups: Array.from(groupMap.values()),
        lastPublishedAtIst: latestDate > 0 ? formatIstTimestamp(new Date(latestDate)) : null,
      };
    });
  } catch {
    return buildFallbackPayload(eventsBySlug);
  }
}

function buildFallbackPayload(
  eventsBySlug: Map<string, { title: string; mode: string; categorySlug: string }>
): LeaderboardPagePayload {
  const flatResults = resultsData.flatMap((rec) =>
    rec.published
      ? rec.winners.map((w, idx) => ({
          id: idx + 1,
          eventSlug: rec.eventSlug,
          collegeId: null,
          teamId: null,
          college: w.college,
          position: w.position,
          awardCategory:
            w.position === 1 ? "Winner" : w.position === 2 ? "Runner-up" : "Second Runner-up",
          participantOrTeam: w.participantOrTeam,
          points: w.points,
          published: true,
          publishedAt: null,
        }))
      : []
  );

  const standings = computeLeaderboardStandings({
    results: flatResults,
    ledgerEntries: [],
    colleges: [],
    eventsBySlug,
    participantCountsByCollegeId: new Map(),
  });

  const publishedEventGroups: PublishedEventResultGroup[] = resultsData
    .filter((r) => r.published)
    .map((r) => ({
      eventSlug: r.eventSlug,
      eventTitle: r.eventTitle,
      categorySlug: r.categorySlug,
      mode: eventsBySlug.get(r.eventSlug)?.mode ?? "solo",
      winners: r.winners.map((w, idx) => ({
        id: `${r.eventSlug}-${idx}`,
        position: w.position,
        awardCategory:
          w.position === 1 ? "Winner" : w.position === 2 ? "Runner-up" : "Second Runner-up",
        participantOrTeam: w.participantOrTeam,
        college: w.college,
        points: w.points,
        judgeRemarks: null,
      })),
    }));

  return { standings, publishedEventGroups, lastPublishedAtIst: null };
}
