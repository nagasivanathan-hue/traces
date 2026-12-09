"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Trophy } from "lucide-react";
import { Badge, Card, EmptyState, Input } from "@/components/ui";
import type { CollegeStanding } from "@/data/results";

export function LeaderboardClient({ standings }: { standings: CollegeStanding[] }) {
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return standings;
    return standings.filter((row) => row.college.toLowerCase().includes(q));
  }, [standings, query]);

  if (standings.length === 0) {
    return (
      <EmptyState
        icon={<Trophy className="h-6 w-6" aria-hidden="true" />}
        title="Overall college standings coming soon"
        description="Official points and college rankings will appear here once rounds conclude on 23 & 24 January 2027 and results are approved by event judges."
        action={
          <div className="flex flex-wrap justify-center gap-3">
            <Link
              href="/events"
              className="inline-flex min-h-11 items-center gap-1.5 rounded-[var(--radius-pill)] bg-[var(--ink)] px-5 py-2 text-sm font-semibold text-[var(--ivory)]"
            >
              <span>Browse 22 Competitions</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href="/schedule"
              className="inline-flex min-h-11 items-center gap-1.5 rounded-[var(--radius-pill)] border border-[var(--ink)]/20 px-5 py-2 text-sm font-semibold text-[var(--ink)]"
            >
              <span>View Schedule</span>
            </Link>
          </div>
        }
      />
    );
  }

  return (
    <Card className="border-2 border-[var(--gold)] bg-[var(--charcoal)] p-6 text-[var(--ivory)] shadow-[var(--shadow-3)] sm:p-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-[var(--ivory)]/15 pb-4">
        <div>
          <Badge tone="gold">Approved Standings</Badge>
          <h2 className="mt-2 font-[family-name:var(--font-display)] text-2xl font-extrabold text-[var(--ivory)]">
            College Leaderboard ({filtered.length})
          </h2>
        </div>
        <div className="w-full max-w-xs">
          <Input
            label="Search college"
            placeholder="Filter by college name…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="bg-[var(--ivory)] text-[var(--ink)]"
          />
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-[var(--ivory)]/20 text-xs font-bold text-[var(--gold)] uppercase">
              <th className="py-3 pr-4">Rank</th>
              <th className="py-3 pr-4">College Name</th>
              <th className="py-3 pr-4">1st</th>
              <th className="py-3 pr-4">2nd</th>
              <th className="py-3 pr-4">3rd</th>
              <th className="py-3 text-right">Points</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--ivory)]/10">
            {filtered.map((row, idx) => {
              const rank = idx + 1;
              const rowClass =
                rank === 1
                  ? "bg-[var(--gold)]/20 text-[var(--gold)]"
                  : rank === 2
                    ? "bg-[var(--ivory)]/10 text-[var(--ivory)]"
                    : rank === 3
                      ? "bg-[var(--coral)]/15 text-[var(--ivory)]"
                      : "text-[var(--plum-muted)]";
              return (
                <tr key={row.college} className={rowClass}>
                  <td className="py-3 pr-4 font-mono font-extrabold">#{rank}</td>
                  <td className="py-3 pr-4 font-bold">{row.college}</td>
                  <td className="py-3 pr-4">{row.gold}</td>
                  <td className="py-3 pr-4">{row.silver}</td>
                  <td className="py-3 pr-4">{row.bronze}</td>
                  <td className="py-3 text-right font-mono font-extrabold">{row.points}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
