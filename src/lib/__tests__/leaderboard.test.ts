import { describe, expect, it } from "vitest";
import { computeLeaderboardStandings } from "@/lib/leaderboard";

const baseEvents = new Map<string, { title: string; mode: string; categorySlug: string }>([
  ["solo-singing", { title: "Solo Singing", mode: "solo", categorySlug: "music-and-dance" }],
  ["group-dance", { title: "DYNAMIX Group Dance", mode: "team", categorySlug: "music-and-dance" }],
  ["short-film", { title: "Short Film", mode: "team", categorySlug: "other-competitions" }],
  ["quiz", { title: "General Quiz", mode: "solo", categorySlug: "other-competitions" }],
]);

const colleges = [
  { id: 1, name: "College Alpha", canonicalName: "College Alpha", logoUrl: "/logo-a.png" },
  { id: 2, name: "College Beta", canonicalName: "College Beta", logoUrl: null },
  { id: 3, name: "College Gamma", canonicalName: "College Gamma", logoUrl: null },
  { id: 4, name: "College Delta", canonicalName: "College Delta", logoUrl: null },
  { id: 5, name: "College Epsilon", canonicalName: "College Epsilon", logoUrl: null },
];

describe("P5 Leaderboard Scoring, Tie-Breaks, Team Rules & Append-Only Reversals", () => {
  it("returns empty array when zero published results exist", () => {
    const standings = computeLeaderboardStandings({
      results: [
        {
          id: 1,
          eventSlug: "solo-singing",
          collegeId: 1,
          teamId: null,
          college: "College Alpha",
          position: 1,
          awardCategory: "Winner",
          participantOrTeam: "Draft Winner",
          points: 10,
          published: false,
          publishedAt: null,
        },
      ],
      ledgerEntries: [],
      colleges,
      eventsBySlug: baseEvents,
      participantCountsByCollegeId: new Map(),
    });
    expect(standings).toEqual([]);
  });

  it("applies exact tie-break (points -> 1st -> 2nd -> 3rd) and formats shared rank T-3 cleanly", () => {
    const standings = computeLeaderboardStandings({
      results: [
        // Alpha: 15 pts (1st + 3rd) -> #1
        {
          id: 1,
          eventSlug: "solo-singing",
          collegeId: 1,
          teamId: null,
          college: "College Alpha",
          position: 1,
          awardCategory: "Winner",
          participantOrTeam: "A1",
          points: 10,
          published: true,
          publishedAt: new Date("2027-01-23T12:00:00+05:30"),
        },
        {
          id: 2,
          eventSlug: "quiz",
          collegeId: 1,
          teamId: null,
          college: "College Alpha",
          position: 3,
          awardCategory: "Second Runner-up",
          participantOrTeam: "A2",
          points: 5,
          published: true,
          publishedAt: new Date("2027-01-23T12:00:00+05:30"),
        },
        // Beta: 14 pts (two 2nd places) -> #2
        {
          id: 3,
          eventSlug: "solo-singing",
          collegeId: 2,
          teamId: null,
          college: "College Beta",
          position: 2,
          awardCategory: "Runner-up",
          participantOrTeam: "B1",
          points: 7,
          published: true,
          publishedAt: new Date("2027-01-23T12:00:00+05:30"),
        },
        {
          id: 4,
          eventSlug: "quiz",
          collegeId: 2,
          teamId: null,
          college: "College Beta",
          position: 2,
          awardCategory: "Runner-up",
          participantOrTeam: "B2",
          points: 7,
          published: true,
          publishedAt: new Date("2027-01-23T12:00:00+05:30"),
        },
        // Gamma & Delta exact tie: 10 pts each, 1st x1 -> T-3 and T-3
        {
          id: 5,
          eventSlug: "group-dance",
          collegeId: 3,
          teamId: 11,
          college: "College Gamma",
          position: 1,
          awardCategory: "Winner",
          participantOrTeam: "Gamma Crew",
          points: 10,
          published: true,
          publishedAt: new Date("2027-01-23T12:00:00+05:30"),
        },
        {
          id: 6,
          eventSlug: "short-film",
          collegeId: 4,
          teamId: 12,
          college: "College Delta",
          position: 1,
          awardCategory: "Winner",
          participantOrTeam: "Delta Crew",
          points: 10,
          published: true,
          publishedAt: new Date("2027-01-23T12:00:00+05:30"),
        },
        // Epsilon: 5 pts -> Rank #5 (skips 4!)
        {
          id: 7,
          eventSlug: "group-dance",
          collegeId: 5,
          teamId: 13,
          college: "College Epsilon",
          position: 3,
          awardCategory: "Second Runner-up",
          participantOrTeam: "Eps Crew",
          points: 5,
          published: true,
          publishedAt: new Date("2027-01-23T12:00:00+05:30"),
        },
      ],
      ledgerEntries: [],
      colleges,
      eventsBySlug: baseEvents,
      participantCountsByCollegeId: new Map([
        [1, 18],
        [2, 12],
      ]),
      previousRanksByCollegeKey: new Map([
        ["id:1", 2], // Alpha moved 2 -> 1 (+1)
        ["id:2", 1], // Beta moved 1 -> 2 (-1)
        ["id:3", 3], // Gamma stayed 3 -> T-3 (0)
      ]),
    });

    expect(standings.map((s) => `${s.college}:${s.rankDisplay}`)).toEqual([
      "College Alpha:1",
      "College Beta:2",
      "College Delta:T-3",
      "College Gamma:T-3",
      "College Epsilon:5",
    ]);
    expect(standings[0]?.rankDelta).toBe(1);
    expect(standings[0]?.participantCount).toBe(18);
    expect(standings[1]?.rankDelta).toBe(-1);
    expect(standings[2]?.rankDelta).toBeNull(); // Delta is NEW
    expect(standings[3]?.rankDelta).toBe(0);
  });

  it("awards team event points once per college team even if multiple member rows exist, and nets ledger reversals", () => {
    const standings = computeLeaderboardStandings({
      results: [
        // Same college team submitted twice for same team event & position -> counted ONCE
        {
          id: 10,
          eventSlug: "group-dance",
          collegeId: 1,
          teamId: 99,
          college: "College Alpha",
          position: 1,
          awardCategory: "Winner",
          participantOrTeam: "Member 1",
          points: 10,
          published: true,
          publishedAt: new Date("2027-01-23T15:00:00+05:30"),
        },
        {
          id: 11,
          eventSlug: "group-dance",
          collegeId: 1,
          teamId: 99,
          college: "College Alpha",
          position: 1,
          awardCategory: "Winner",
          participantOrTeam: "Member 2",
          points: 10,
          published: true,
          publishedAt: new Date("2027-01-23T15:00:00+05:30"),
        },
        // Ledger reversal test on Beta (credited +7, then reversed -7 for an unpublished entry + +10 active)
        {
          id: 12,
          eventSlug: "solo-singing",
          collegeId: 2,
          teamId: null,
          college: "College Beta",
          position: 1,
          awardCategory: "Winner",
          participantOrTeam: "Singer Beta",
          points: 10,
          published: true,
          publishedAt: new Date("2027-01-23T15:00:00+05:30"),
        },
      ],
      ledgerEntries: [
        {
          id: 101,
          resultId: 10,
          collegeId: 1,
          eventSlug: "group-dance",
          pointsDelta: 10,
          reason: "Published Winner (#1)",
          reversesLedgerId: null,
          createdAt: new Date("2027-01-23T15:01:00+05:30"),
        },
        {
          id: 102,
          resultId: 12,
          collegeId: 2,
          eventSlug: "solo-singing",
          pointsDelta: 7,
          reason: "Initial #2",
          reversesLedgerId: null,
          createdAt: new Date("2027-01-23T15:01:00+05:30"),
        },
        {
          id: 103,
          resultId: 12,
          collegeId: 2,
          eventSlug: "solo-singing",
          pointsDelta: -7,
          reason: "Reversal",
          reversesLedgerId: 102,
          createdAt: new Date("2027-01-23T15:02:00+05:30"),
        },
        {
          id: 104,
          resultId: 12,
          collegeId: 2,
          eventSlug: "solo-singing",
          pointsDelta: 10,
          reason: "Upgraded to #1",
          reversesLedgerId: null,
          createdAt: new Date("2027-01-23T15:03:00+05:30"),
        },
      ],
      colleges,
      eventsBySlug: baseEvents,
      participantCountsByCollegeId: new Map(),
    });

    const alpha = standings.find((s) => s.college === "College Alpha");
    const beta = standings.find((s) => s.college === "College Beta");
    expect(alpha?.points).toBe(10);
    expect(alpha?.achievementsCount).toBe(1);
    expect(beta?.points).toBe(10);
    expect(beta?.history).toHaveLength(3);
  });
});
