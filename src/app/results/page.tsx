import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Trophy } from "lucide-react";
import { JsonLd } from "@/components/seo/JsonLd";
import { Badge, Card, EmptyState } from "@/components/ui";
import { siteConfig } from "@/config/site";
import { resultsData, type CollegeStanding } from "@/data/results";
import { buildBreadcrumbJsonLd, buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Live Results & Standings",
  description: `Competition winners, category podiums, and overall trophy standings for ${siteConfig.name} 2027.`,
  path: "/results",
});

function buildCollegeLeaderboard(): CollegeStanding[] {
  const map = new Map<string, CollegeStanding>();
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

export default function ResultsPage() {
  const publishedRecords = resultsData.filter((r) => r.published);
  const leaderboard = buildCollegeLeaderboard();

  return (
    <>
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Results", path: "/results" },
        ])}
      />
      <main className="min-h-[70vh] bg-[var(--ivory)] py-12 sm:py-16">
        <div className="mx-auto max-w-6xl space-y-12 px-4 sm:px-8">
          <div className="max-w-3xl">
            <Badge tone="gold">Podium &amp; Standings</Badge>
            <h1 className="text-display-lg mt-4 text-[var(--ink)]">
              Official Results
            </h1>
            <p className="mt-3 text-base text-[var(--muted)] sm:text-lg">
              Verified competition results and college leaderboard across the{" "}
              {siteConfig.prizePool} prize pool at {siteConfig.name} 2027 ({siteConfig.dates.display}).
            </p>
          </div>

          {publishedRecords.length === 0 ? (
            <EmptyState
              icon={<Trophy className="h-6 w-6" aria-hidden="true" />}
              title="Results will publish live during TRACES 2027"
              description="Once rounds conclude on 23 & 24 January 2027 and scores are verified by event judges, category winners and approved college standings will appear here."
              action={
                <div className="flex flex-wrap justify-center gap-3">
                  <Link
                    href="/events"
                    className="inline-flex min-h-11 items-center gap-1.5 rounded-[var(--radius-pill)] bg-[var(--ink)] px-5 py-2 text-sm font-semibold text-[var(--ivory)]"
                  >
                    <span>Explore 22 Competitions</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                  <Link
                    href="/schedule"
                    className="inline-flex min-h-11 items-center gap-1.5 rounded-[var(--radius-pill)] border border-[var(--ink)]/20 px-5 py-2 text-sm font-semibold text-[var(--ink)] hover:bg-[var(--paper)]"
                  >
                    <span>View Schedule</span>
                  </Link>
                </div>
              }
            />
          ) : (
            <div className="space-y-10">
              {leaderboard.length > 0 ? (
                <Card accentVar="var(--gold)" className="p-6">
                  <h2 className="font-[family-name:var(--font-display)] text-2xl font-extrabold text-[var(--ink)]">
                    College Leaderboard
                  </h2>
                  <div className="mt-4 overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead>
                        <tr className="border-b border-[var(--ink)]/15 text-xs font-bold text-[var(--muted)] uppercase">
                          <th className="py-2 pr-4">Rank</th>
                          <th className="py-2 pr-4">College</th>
                          <th className="py-2 pr-4">1st</th>
                          <th className="py-2 pr-4">2nd</th>
                          <th className="py-2 pr-4">3rd</th>
                          <th className="py-2">Points</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--ink)]/10">
                        {leaderboard.map((row, idx) => (
                          <tr key={row.college}>
                            <td className="py-2.5 pr-4 font-mono font-bold">#{idx + 1}</td>
                            <td className="py-2.5 pr-4 font-bold text-[var(--ink)]">
                              {row.college}
                            </td>
                            <td className="py-2.5 pr-4">{row.gold}</td>
                            <td className="py-2.5 pr-4">{row.silver}</td>
                            <td className="py-2.5 pr-4">{row.bronze}</td>
                            <td className="py-2.5 font-mono font-extrabold text-[var(--blue)]">
                              {row.points}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </Card>
              ) : null}

              <div className="grid gap-5 md:grid-cols-2">
                {publishedRecords.map((record) => {
                  const cat = siteConfig.categories.find(
                    (c) => c.slug === record.categorySlug
                  );
                  return (
                    <Card
                      key={record.eventSlug}
                      accentVar={cat?.cssVar ?? "var(--gold)"}
                      className="p-6"
                    >
                      <Badge tone="ink">{cat?.shortName ?? "Competition"}</Badge>
                      <h2 className="mt-3 font-[family-name:var(--font-display)] text-xl font-extrabold text-[var(--ink)]">
                        {record.eventTitle}
                      </h2>
                      <ol className="mt-4 space-y-2">
                        {record.winners.map((w) => (
                          <li
                            key={`${record.eventSlug}-${w.position}-${w.participantOrTeam}`}
                            className="flex items-center justify-between gap-3 rounded-[var(--radius-md)] bg-[var(--paper)] px-3 py-2 text-sm"
                          >
                            <div>
                              <span className="font-bold text-[var(--ink)]">
                                #{w.position} · {w.participantOrTeam}
                              </span>
                              {w.college ? (
                                <p className="text-xs text-[var(--muted)]">{w.college}</p>
                              ) : null}
                            </div>
                            {typeof w.points === "number" ? (
                              <span className="font-[family-name:var(--font-mono)] text-xs font-bold text-[var(--blue)]">
                                {w.points} pts
                              </span>
                            ) : null}
                          </li>
                        ))}
                      </ol>
                    </Card>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </main>
    </>
  );
}
