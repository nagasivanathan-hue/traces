import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Trophy } from "lucide-react";
import { JsonLd } from "@/components/seo/JsonLd";
import { Badge, Card, EmptyState } from "@/components/ui";
import { siteConfig } from "@/config/site";
import { loadLeaderboardPayload } from "@/lib/leaderboard";
import { buildBreadcrumbJsonLd, buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Live Results & Standings",
  description: `Competition winners, category podiums, and overall trophy standings for ${siteConfig.name} 2027.`,
  path: "/results",
});

export const dynamic = "force-dynamic";

export default async function ResultsPage() {
  const { standings, publishedEventGroups } = await loadLeaderboardPayload();

  return (
    <>
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Results", path: "/results" },
        ])}
      />
      <main className="min-h-[70vh] bg-[var(--bg)] py-12 sm:py-16">
        <div className="mx-auto max-w-6xl space-y-12 px-4 sm:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-3xl">
              <Badge tone="gold">Podium &amp; Standings</Badge>
              <h1 className="text-display-lg mt-4 text-[var(--text)]">
                Official Results
              </h1>
              <p className="mt-3 text-base text-[var(--text-muted)] sm:text-lg">
                Verified competition results and college leaderboard across the{" "}
                {siteConfig.prizePool} prize pool at {siteConfig.name} 2027 (
                {siteConfig.dates.display}).
              </p>
            </div>
            <Link
              href="/leaderboard"
              className="inline-flex min-h-11 items-center gap-1.5 text-sm font-bold text-[var(--blue-text)] hover:underline"
            >
              <span>Full College Leaderboard</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          {publishedEventGroups.length === 0 ? (
            <EmptyState
              icon={<Trophy className="h-6 w-6" aria-hidden="true" />}
              title="Results will publish live during TRACES 2027"
              description="Once rounds conclude on 23 & 24 January 2027 and scores are verified by event judges, category winners and approved college standings will appear here."
              action={
                <div className="flex flex-wrap justify-center gap-3">
                  <Link
                    href="/events"
                    className="inline-flex min-h-11 items-center gap-1.5 rounded-[var(--radius-pill)] bg-[var(--blue)] px-5 py-2 text-sm font-semibold text-[var(--cream)]"
                  >
                    <span>Explore 22 Competitions</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                  <Link
                    href="/schedule"
                    className="inline-flex min-h-11 items-center gap-1.5 rounded-[var(--radius-pill)] border border-[var(--border-strong)]/20 px-5 py-2 text-sm font-semibold text-[var(--text)] hover:bg-[var(--bg-alt)]"
                  >
                    <span>View Schedule</span>
                  </Link>
                </div>
              }
            />
          ) : (
            <div className="space-y-10">
              {standings.length > 0 ? (
                <Card accentVar="var(--gold)" className="p-6">
                  <h2 className="font-[family-name:var(--font-display)] text-2xl font-extrabold text-[var(--text)]">
                    College Standings Snapshot
                  </h2>
                  <div className="mt-4 overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead>
                        <tr className="border-b border-[var(--border-strong)]/15 text-xs font-bold text-[var(--text-muted)] uppercase">
                          <th className="py-2 pr-4">Rank</th>
                          <th className="py-2 pr-4">College</th>
                          <th className="py-2 pr-4">1st</th>
                          <th className="py-2 pr-4">2nd</th>
                          <th className="py-2 pr-4">3rd</th>
                          <th className="py-2 text-right">Points</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--ivory)]/10">
                        {standings.map((row) => (
                          <tr key={row.collegeKey}>
                            <td className="py-2.5 pr-4 font-mono font-bold">
                              {row.isTied ? row.rankDisplay : `#${row.rankDisplay}`}
                            </td>
                            <td className="py-2.5 pr-4 font-bold text-[var(--text)]">
                              {row.college}
                            </td>
                            <td className="py-2.5 pr-4">{row.gold}</td>
                            <td className="py-2.5 pr-4">{row.silver}</td>
                            <td className="py-2.5 pr-4">{row.bronze}</td>
                            <td className="py-2.5 text-right font-mono font-extrabold text-[var(--blue-text)]">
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
                {publishedEventGroups.map((rec) => (
                  <Card key={rec.eventSlug} accentVar="var(--magenta)" className="p-6">
                    <div className="flex items-center justify-between gap-2">
                      <Badge tone="teal">Verified</Badge>
                      <span className="font-mono text-xs text-[var(--text-muted)] uppercase">
                        {rec.mode}
                      </span>
                    </div>
                    <h3 className="mt-2 font-[family-name:var(--font-display)] text-xl font-extrabold text-[var(--text)]">
                      {rec.eventTitle}
                    </h3>
                    <ol className="mt-4 space-y-2.5">
                      {rec.winners.map((w) => (
                        <li
                          key={w.id}
                          className="flex items-center justify-between rounded-[var(--radius-md)] bg-[var(--bg-alt)] px-4 py-2.5 text-sm"
                        >
                          <div>
                            <span className="font-mono font-extrabold text-[var(--blue-text)]">
                              #{w.position}
                            </span>{" "}
                            <span className="font-bold text-[var(--text)]">
                              {w.participantOrTeam}
                            </span>
                            {w.college ? (
                              <span className="block text-xs text-[var(--text-muted)]">{w.college}</span>
                            ) : null}
                          </div>
                          <Badge tone="gold">{w.points} pts</Badge>
                        </li>
                      ))}
                    </ol>
                  </Card>
                ))}
              </div>
            </div>
          )}
        </div>
      </main>
    </>
  );
}
