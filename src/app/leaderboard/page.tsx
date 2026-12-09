import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { LeaderboardClient } from "@/components/leaderboard/LeaderboardClient";
import { JsonLd } from "@/components/seo/JsonLd";
import { Badge } from "@/components/ui";
import { siteConfig } from "@/config/site";
import { getDb, isDatabaseConfigured } from "@/db";
import * as schema from "@/db/schema";
import { resultsData, type CollegeStanding } from "@/data/results";
import { buildBreadcrumbJsonLd, buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "College Leaderboard",
  description: `Live verified intercollegiate championship standings and points table for ${siteConfig.name} 2027.`,
  path: "/leaderboard",
});

export const dynamic = "force-dynamic";

async function loadApprovedStandings(): Promise<CollegeStanding[]> {
  const map = new Map<string, CollegeStanding>();

  if (isDatabaseConfigured()) {
    try {
      const db = getDb();
      const rows = await db.select().from(schema.results);
      for (const r of rows) {
        if (!r.published || !r.college) continue;
        const cur = map.get(r.college) ?? {
          college: r.college,
          points: 0,
          gold: 0,
          silver: 0,
          bronze: 0,
        };
        cur.points += r.points;
        if (r.position === 1) cur.gold += 1;
        if (r.position === 2) cur.silver += 1;
        if (r.position === 3) cur.bronze += 1;
        map.set(r.college, cur);
      }
    } catch {
      // Fallback to static results below if DB unavailable
    }
  }

  for (const rec of resultsData) {
    if (!rec.published) continue;
    for (const w of rec.winners) {
      if (!w.college) continue;
      const cur = map.get(w.college) ?? {
        college: w.college,
        points: 0,
        gold: 0,
        silver: 0,
        bronze: 0,
      };
      cur.points += w.points;
      if (w.position === 1) cur.gold += 1;
      if (w.position === 2) cur.silver += 1;
      if (w.position === 3) cur.bronze += 1;
      map.set(w.college, cur);
    }
  }

  return Array.from(map.values()).sort(
    (a, b) => b.points - a.points || b.gold - a.gold
  );
}

export default async function LeaderboardPage() {
  const standings = await loadApprovedStandings();

  return (
    <>
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Leaderboard", path: "/leaderboard" },
        ])}
      />
      <main className="min-h-[75vh] bg-[var(--ivory)] py-12 sm:py-16">
        <div className="mx-auto max-w-6xl space-y-10 px-4 sm:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-3xl">
              <Badge tone="gold">Official Trophy Standings</Badge>
              <h1 className="text-display-lg mt-4 text-[var(--ink)]">
                Leaderboard
              </h1>
              <p className="mt-3 text-base text-[var(--muted)] sm:text-lg">
                Approved college standings compiled strictly from verified competition results across{" "}
                {siteConfig.name} 2027 ({siteConfig.dates.display}).
              </p>
            </div>
            <Link
              href="/results"
              className="inline-flex min-h-11 items-center gap-1.5 text-sm font-bold text-[var(--blue)] hover:underline"
            >
              <span>Event-by-Event Results</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <LeaderboardClient standings={standings} />
        </div>
      </main>
    </>
  );
}
