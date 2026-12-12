import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { LeaderboardClient } from "@/components/leaderboard/LeaderboardClient";
import { JsonLd } from "@/components/seo/JsonLd";
import { Badge } from "@/components/ui";
import { siteConfig } from "@/config/site";
import { getEnv } from "@/lib/env";
import { loadLeaderboardPayload } from "@/lib/leaderboard";
import { buildBreadcrumbJsonLd, buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "College Leaderboard",
  description: `Live verified intercollegiate championship standings, tie-breaks, and append-only points history for ${siteConfig.name} 2027.`,
  path: "/leaderboard",
});

export const dynamic = "force-dynamic";

export default async function LeaderboardPage() {
  const env = getEnv();
  const { standings, lastPublishedAtIst } = await loadLeaderboardPayload();

  return (
    <>
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Leaderboard", path: "/leaderboard" },
        ])}
      />
      <main className="min-h-[75vh] bg-[var(--bg)] py-12 sm:py-16">
        <div className="mx-auto max-w-6xl space-y-10 px-4 sm:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-3xl">
              <Badge tone="gold">Official Trophy Standings</Badge>
              <h1 className="text-display-lg mt-4 text-[var(--text)]">
                Leaderboard
              </h1>
              <p className="mt-3 text-base text-[var(--text-muted)] sm:text-lg">
                Verified college standings compiled strictly from published judge results via the
                append-only points ledger across {siteConfig.name} 2027 ({siteConfig.dates.display}).
              </p>
              {lastPublishedAtIst ? (
                <p className="mt-1 font-mono text-xs font-bold text-[var(--blue-text)]">
                  Last result publish: {lastPublishedAtIst}
                </p>
              ) : null}
            </div>
            <Link
              href="/results"
              className="inline-flex min-h-11 items-center gap-1.5 text-sm font-bold text-[var(--blue-text)] hover:underline"
            >
              <span>Event-by-Event Results</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <LeaderboardClient
            standings={standings}
            minColleges={env.PARTICIPANTS_SECTION_MIN}
          />
        </div>
      </main>
    </>
  );
}
