"use client";

import { Fragment, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowDown, ArrowRight, ArrowUp, ChevronDown, ChevronUp, Minus, Sparkles, Trophy } from "lucide-react";
import { Badge, Card, EmptyState, Input } from "@/components/ui";
import type { RankedCollegeStanding } from "@/lib/leaderboard";

function RankChangeBadge({ delta }: { delta: number | null }) {
  if (delta === null) {
    return (
      <span className="inline-flex items-center gap-1 rounded-[var(--radius-pill)] bg-[var(--blue-tint)] px-2 py-0.5 font-mono text-[10px] font-bold text-[var(--blue-text)] uppercase">
        <Sparkles className="h-2.5 w-2.5" aria-hidden="true" />
        NEW
      </span>
    );
  }
  if (delta > 0) {
    return (
      <span className="inline-flex items-center gap-0.5 rounded-[var(--radius-pill)] bg-[var(--teal-tint)] px-2 py-0.5 font-mono text-[10px] font-extrabold text-[var(--aqua)]">
        <ArrowUp className="h-2.5 w-2.5" aria-hidden="true" />
        +{delta}
      </span>
    );
  }
  if (delta < 0) {
    return (
      <span className="inline-flex items-center gap-0.5 rounded-[var(--radius-pill)] bg-[var(--crimson-tint)] px-2 py-0.5 font-mono text-[10px] font-extrabold text-[var(--red)]">
        <ArrowDown className="h-2.5 w-2.5" aria-hidden="true" />
        {delta}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-0.5 font-mono text-[11px] font-semibold text-[var(--text-muted)]">
      <Minus className="h-3 w-3" aria-hidden="true" />
    </span>
  );
}

export function LeaderboardClient({
  standings,
  minColleges = 5,
}: {
  standings: RankedCollegeStanding[];
  minColleges?: number;
}) {
  const [query, setQuery] = useState("");
  const [expandedCollegeKey, setExpandedCollegeKey] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return standings;
    return standings.filter((row) => row.college.toLowerCase().includes(q));
  }, [standings, query]);

  if (standings.length === 0 || standings.length < minColleges) {
    return (
      <EmptyState
        icon={<Trophy className="h-6 w-6" aria-hidden="true" />}
        title={
          standings.length === 0
            ? "Overall college standings coming soon"
            : "Colleges appear here as registrations open"
        }
        description="Official points and college rankings will appear here once rounds conclude on 23 & 24 January 2027 and approved standings are published."
        action={
          <div className="flex flex-wrap justify-center gap-3">
            <Link
              href="/events"
              className="inline-flex min-h-11 items-center gap-1.5 rounded-[var(--radius-pill)] bg-[var(--maroon)] px-5 py-2 text-sm font-semibold text-[var(--cream)] hover:bg-[var(--maroon-bright)]"
            >
              <span>Browse 22 Competitions</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href="/schedule"
              className="inline-flex min-h-11 items-center gap-1.5 rounded-[var(--radius-pill)] border border-[var(--border-strong)]/20 px-5 py-2 text-sm font-semibold text-[var(--text)]"
            >
              <span>View Schedule</span>
            </Link>
          </div>
        }
      />
    );
  }

  const leader = standings[0];

  return (
    <Card className="border border-[var(--border-subtle)] bg-[var(--surface-card)] p-6 text-[var(--text)] shadow-[var(--shadow-2)] sm:p-8">
      {leader ? (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-[var(--radius-md)] border border-[var(--amber)]/35 bg-[var(--raised)] px-5 py-4">
          <div className="flex items-center gap-4">
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[var(--amber)]/15 text-[var(--gold)]">
              <Trophy className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <p className="font-mono text-[11px] font-bold tracking-wider text-[var(--gold)] uppercase">
                Current Overall Leader
              </p>
              <p className="font-[family-name:var(--font-display)] text-lg font-extrabold text-[var(--ivory)]">
                {leader.college} · {leader.points} pts
              </p>
            </div>
          </div>
          <Badge tone="gold">Rank #{leader.rankDisplay}</Badge>
        </div>
      ) : null}

      <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
        <div>
          <Badge tone="gold">Approved Standings</Badge>
          <h2 className="mt-2 font-[family-name:var(--font-display)] text-2xl font-extrabold text-[var(--text)]">
            College Leaderboard ({filtered.length})
          </h2>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            Tie-break: Total Points → 1st Places → 2nd Places → 3rd Places (shared rank shown as T-rank).
          </p>
        </div>
        <div className="w-full max-w-xs">
          <Input
            label="Search college"
            placeholder="Filter by college name…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-[var(--border-subtle)] text-xs font-bold text-[var(--blue-text)] uppercase">
              <th className="py-3 pr-4">Rank</th>
              <th className="py-3 pr-4">College</th>
              <th className="py-3 pr-4 text-right">Participants</th>
              <th className="py-3 pr-4 text-right">Achievements</th>
              <th className="py-3 pr-4 text-right">Points</th>
              <th className="py-3 text-right">History</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-subtle)]">
            {filtered.map((row) => {
              const rowClass =
                row.rank === 1
                  ? "bg-[var(--gold-tint)] text-[var(--text)]"
                  : row.rank === 2
                    ? "bg-[var(--blue-tint)] text-[var(--text)]"
                    : row.rank === 3
                      ? "bg-[var(--magenta-tint)] text-[var(--text)]"
                      : "text-[var(--text)]";
              const isExpanded = expandedCollegeKey === row.collegeKey;
              const initials = row.college
                .split(/\s+/)
                .filter(Boolean)
                .slice(0, 2)
                .map((w) => w[0]?.toUpperCase() ?? "")
                .join("");

              return (
                <Fragment key={row.collegeKey}>
                  <tr className={rowClass}>
                    <td className="py-3 pr-4">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono font-extrabold">
                          {row.isTied ? row.rankDisplay : `#${row.rankDisplay}`}
                        </span>
                        <RankChangeBadge delta={row.rankDelta} />
                      </div>
                    </td>
                    <td className="py-3 pr-4">
                      <div className="flex items-center gap-2.5">
                        {row.logoUrl ? (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img
                            src={row.logoUrl}
                            alt=""
                            className="h-8 w-8 shrink-0 rounded-full border border-[var(--border-strong)]/15 bg-[var(--surface-card)] object-contain p-0.5"
                          />
                        ) : (
                          <span
                            aria-hidden="true"
                            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[var(--border-strong)]/15 bg-[var(--bg-alt)] font-mono text-xs font-extrabold text-[var(--text)]"
                          >
                            {initials || "TC"}
                          </span>
                        )}
                        <span className="font-bold">{row.college}</span>
                      </div>
                    </td>
                    <td className="py-3 pr-4 text-right font-mono font-semibold">
                      {row.participantCount}
                    </td>
                    <td className="py-3 pr-4 text-right">
                      <span className="font-mono font-bold">{row.achievementsCount}</span>
                      <span className="ml-1.5 text-[11px] text-[var(--text-muted)]">
                        ({row.gold}G / {row.silver}S / {row.bronze}B)
                      </span>
                    </td>
                    <td className="py-3 pr-4 text-right font-mono font-extrabold text-[var(--blue-text)]">
                      {row.points}
                    </td>
                    <td className="py-3 text-right">
                      <button
                        type="button"
                        aria-expanded={isExpanded}
                        onClick={() =>
                          setExpandedCollegeKey(isExpanded ? null : row.collegeKey)
                        }
                        className="inline-flex min-h-9 items-center gap-1 rounded-[var(--radius-pill)] border border-[var(--border-strong)]/20 bg-[var(--surface-card)] px-3 py-1 text-xs font-bold text-[var(--text)] hover:bg-[var(--bg-alt)]"
                      >
                        <span>Ledger ({row.history.length})</span>
                        {isExpanded ? (
                          <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                          <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                      </button>
                    </td>
                  </tr>

                  {isExpanded ? (
                    <tr className="bg-[var(--bg-alt)]/70">
                      <td colSpan={6} className="px-4 py-3">
                        <p className="mb-2 font-mono text-[11px] font-bold tracking-wider text-[var(--blue-text)] uppercase">
                          Append-Only Points History — {row.college}
                        </p>
                        {row.history.length === 0 ? (
                          <p className="text-xs text-[var(--text-muted)]">
                            No ledger entries recorded.
                          </p>
                        ) : (
                          <ul className="space-y-1.5 text-xs">
                            {row.history.map((h) => (
                              <li
                                key={h.id}
                                className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-sm)] border border-[var(--border-strong)]/10 bg-[var(--surface-card)] px-3 py-2"
                              >
                                <div>
                                  <span className="font-bold text-[var(--text)]">
                                    {h.eventTitle}
                                  </span>{" "}
                                  · <span className="text-[var(--text-muted)]">{h.reason}</span>
                                </div>
                                <div className="flex items-center gap-3 font-mono">
                                  <span
                                    className={
                                      h.pointsDelta < 0
                                        ? "font-extrabold text-[var(--red)]"
                                        : "font-extrabold text-[var(--aqua)]"
                                    }
                                  >
                                    {h.pointsDelta >= 0 ? `+${h.pointsDelta}` : h.pointsDelta} pts
                                  </span>
                                  <span className="text-[11px] text-[var(--text-muted)]">
                                    {h.createdAtIst}
                                  </span>
                                </div>
                              </li>
                            ))}
                          </ul>
                        )}
                      </td>
                    </tr>
                  ) : null}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
