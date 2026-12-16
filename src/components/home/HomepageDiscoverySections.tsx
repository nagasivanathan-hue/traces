import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  BedDouble,
  Building2,
  Compass,
  ExternalLink,
  MapPin,
  MessageCircle,
  Phone,
  Trophy,
  Users,
} from "lucide-react";
import { Badge, Card } from "@/components/ui";
import type { AccommodationConfigData } from "@/config/accommodation";
import { BRAND } from "@/config/brand";
import { siteConfig, type AccreditationConfig } from "@/config/site";
import { sponsorsData } from "@/data/sponsors";
import { CLUB_NAMES, teamData, type ClubRepresentative } from "@/data/team";
import { visitData } from "@/data/visit";
import type { RankedCollegeStanding } from "@/lib/leaderboard";
import type { ParticipatingCollegeItem, PublicVenueItem } from "@/lib/public-data";

export function ParticipatingCollegesSection({
  colleges,
  minColleges,
}: {
  colleges: ParticipatingCollegeItem[];
  minColleges: number;
}) {
  return (
    <section
      aria-labelledby="colleges-heading"
      className="relative z-10 border-t border-[var(--border-soft)] bg-[var(--surface)] py-14 sm:py-16"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-[family-name:var(--font-mono)] text-xs font-bold tracking-[0.2em] text-[var(--aqua)] uppercase">
              Intercollegiate Contingents
            </p>
            <h2 id="colleges-heading" className="text-display-md mt-1 text-[var(--ivory)]">
              Participating Colleges
            </h2>
            <p className="mt-1.5 text-sm text-[var(--soft)]">
              Students from {colleges.length} approved institution{colleges.length === 1 ? "" : "s"} can register directly via our searchable college list.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/register"
              className="inline-flex min-h-10 items-center gap-1.5 rounded-[var(--radius-pill)] border border-[var(--gold)]/45 px-4 py-1.5 text-xs font-bold text-[var(--gold)] transition-colors hover:bg-[var(--raised)]"
            >
              <span>Check Your College</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>

        {colleges.length >= minColleges ? (
          <ul className="mt-6 flex flex-wrap gap-2.5">
            {colleges.map((col) => (
              <li key={col.id}>
                <Badge tone="paper" className="px-3.5 py-1.5">
                  <Building2 className="mr-1.5 h-3.5 w-3.5 text-[var(--gold)]" aria-hidden="true" />
                  {col.name}
                  {col.city ? ` · ${col.city}` : ""}
                </Badge>
              </li>
            ))}
          </ul>
        ) : (
          <Card className="mt-6 flex flex-wrap items-center justify-between gap-4 border-[var(--border-strong)]/25 bg-[var(--night-deep)]/60 p-5">
            <div className="space-y-1">
              <p className="text-sm font-bold text-[var(--ivory)]">
                Approved college directory is live ({colleges.length} verified entr
                {colleges.length === 1 ? "y" : "ies"} published so far).
              </p>
              <p className="text-xs text-[var(--soft)]">
                Visiting college contingents are listed here as institutional registrations are verified.
              </p>
            </div>
            <Link
              href="/contact"
              className="inline-flex min-h-10 items-center gap-1.5 text-xs font-bold text-[var(--aqua)] hover:underline"
            >
              <span>Request College Addition</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </Card>
        )}
      </div>
    </section>
  );
}

export function CampusVenuesPreviewSection({ venues }: { venues: PublicVenueItem[] }) {
  const showcased = venues.slice(0, 6);

  return (
    <section
      aria-labelledby="venues-heading"
      className="relative z-10 border-t border-[var(--border-soft)] bg-[var(--night)] py-16 sm:py-20"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <p className="font-[family-name:var(--font-mono)] text-xs font-bold tracking-[0.2em] text-[var(--rose)] uppercase">
              Venue Discovery · TCE Madurai
            </p>
            <h2 id="venues-heading" className="text-display-md text-display-gradient mt-2">
              Campus &amp; Stage Exploration
            </h2>
            <p className="mt-2 text-sm text-[var(--soft)] sm:text-base">
              Locate every auditorium, seminar hall, and check-in zone across {siteConfig.college}.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <a
              href={visitData.googleMapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center gap-1.5 rounded-[var(--radius-pill)] border border-[var(--border-strong)]/45 px-4 py-2 text-xs font-bold text-[var(--ivory)] hover:border-[var(--gold)] hover:bg-[var(--surface)]"
            >
              <span>Google Maps Directions</span>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
            <Link
              href="/explore"
              className="inline-flex min-h-11 items-center gap-1.5 rounded-[var(--radius-pill)] bg-[var(--maroon)] px-4 py-2 text-xs font-extrabold text-[var(--cream)] hover:bg-[var(--maroon-bright)]"
            >
              <Compass className="h-4 w-4" aria-hidden="true" />
              <span>Interactive Campus Map</span>
            </Link>
          </div>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {showcased.map((venue) => (
            <Link
              key={venue.slug}
              href={`/explore/${venue.slug}`}
              className="group block rounded-[var(--radius-lg)]"
            >
              <Card
                interactive
                accentVar="var(--amber)"
                className="flex h-full flex-col justify-between bg-[var(--surface-card)] p-5 transition-transform duration-200 group-hover:-translate-y-0.5"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex h-9 w-9 items-center justify-center rounded-[var(--radius-md)] bg-[var(--night-deep)] text-[var(--gold)]">
                      <MapPin className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <Badge tone="paper">
                      {venue.events.length} {venue.events.length === 1 ? "Event" : "Events"}
                    </Badge>
                  </div>
                  <h3 className="mt-3 font-[family-name:var(--font-display)] text-base font-extrabold text-[var(--ivory)] group-hover:text-[var(--gold)]">
                    {venue.name}
                  </h3>
                  {venue.locationNote || venue.description ? (
                    <p className="mt-1 line-clamp-2 text-xs text-[var(--soft)]">
                      {venue.locationNote || venue.description}
                    </p>
                  ) : null}
                </div>
                {venue.events.length > 0 ? (
                  <p className="mt-4 border-t border-[var(--border-soft)] pt-3 text-[11px] text-[var(--dim)]">
                    Hosts: {venue.events.slice(0, 3).map((e) => e.title).join(" · ")}
                    {venue.events.length > 3 ? ` +${venue.events.length - 3} more` : ""}
                  </p>
                ) : null}
              </Card>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

export function LeaderboardPreviewSection({
  standings,
  lastPublishedAtIst,
}: {
  standings: RankedCollegeStanding[];
  lastPublishedAtIst: string | null;
}) {
  const topFive = standings.slice(0, 5);

  return (
    <section
      aria-labelledby="leaderboard-preview-heading"
      className="relative z-10 border-t border-[var(--border-soft)] bg-[var(--surface)] py-16 sm:py-20"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <p className="font-[family-name:var(--font-mono)] text-xs font-bold tracking-[0.2em] text-[var(--gold)] uppercase">
              Overall Championship
            </p>
            <h2 id="leaderboard-preview-heading" className="text-display-md text-display-gradient mt-2">
              Leaderboard Preview
            </h2>
            <p className="mt-2 text-sm text-[var(--soft)] sm:text-base">
              Verified intercollegiate trophy standings compiled live from published judge results.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/results"
              className="inline-flex min-h-10 items-center gap-1.5 rounded-[var(--radius-pill)] border border-[var(--border-strong)]/40 px-4 py-1.5 text-xs font-bold text-[var(--ivory)] hover:border-[var(--gold)]"
            >
              <span>Event Results</span>
            </Link>
            <Link
              href="/leaderboard"
              className="inline-flex min-h-10 items-center gap-1.5 rounded-[var(--radius-pill)] bg-[var(--gold)] px-4 py-1.5 text-xs font-extrabold text-[var(--night)] hover:brightness-110"
            >
              <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Full Leaderboard</span>
            </Link>
          </div>
        </div>

        {topFive.length > 0 ? (
          <Card accentVar="var(--gold)" className="mt-8 overflow-hidden bg-[var(--night-deep)] p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[var(--border-soft)] bg-[var(--surface)] text-xs font-bold text-[var(--gold)] uppercase">
                    <th className="px-5 py-3">Rank</th>
                    <th className="px-5 py-3">College</th>
                    <th className="px-4 py-3 text-center">1st</th>
                    <th className="px-4 py-3 text-center">2nd</th>
                    <th className="px-4 py-3 text-center">3rd</th>
                    <th className="px-5 py-3 text-right">Points</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--ivory)]/10">
                  {topFive.map((row) => (
                    <tr key={row.collegeKey} className="hover:bg-[var(--surface)]/60">
                      <td className="px-5 py-3 font-mono font-extrabold text-[var(--gold)]">
                        #{row.rankDisplay}
                      </td>
                      <td className="px-5 py-3 font-bold text-[var(--ivory)]">{row.college}</td>
                      <td className="px-4 py-3 text-center text-[var(--soft)]">{row.gold}</td>
                      <td className="px-4 py-3 text-center text-[var(--soft)]">{row.silver}</td>
                      <td className="px-4 py-3 text-center text-[var(--soft)]">{row.bronze}</td>
                      <td className="px-5 py-3 text-right font-mono font-extrabold text-[var(--aqua)]">
                        {row.points}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {lastPublishedAtIst ? (
              <p className="border-t border-[var(--border-soft)] px-5 py-2.5 font-mono text-[11px] text-[var(--dim)]">
                Last verified update: {lastPublishedAtIst}
              </p>
            ) : null}
          </Card>
        ) : (
          <Card accentVar="var(--gold)" className="mt-8 flex flex-wrap items-center justify-between gap-4 bg-[var(--night-deep)] p-6">
            <div className="flex items-start gap-4">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[var(--radius-md)] border border-[var(--gold)]/35 bg-[var(--maroon)]/40 text-[var(--gold)]">
                <Trophy className="h-6 w-6" aria-hidden="true" />
              </span>
              <div>
                <Badge tone="gold">Awaiting Competition Days ({siteConfig.dates.displayShort})</Badge>
                <h3 className="mt-2 font-[family-name:var(--font-display)] text-lg font-extrabold text-[var(--ivory)]">
                  Live Championship Standings Open on Fest Days
                </h3>
                <p className="mt-1 max-w-2xl text-xs leading-relaxed text-[var(--soft)]">
                  Points from all {siteConfig.categories.length} clusters update directly from our
                  append-only verified judge ledger as soon as results are published during {BRAND.name}.
                </p>
              </div>
            </div>
            <Link
              href="/leaderboard"
              className="inline-flex min-h-11 items-center gap-1.5 rounded-[var(--radius-pill)] border border-[var(--gold)]/55 px-4 py-2 text-xs font-bold text-[var(--gold)] hover:bg-[var(--raised)]"
            >
              <span>Inspect Scoring Rules</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </Card>
        )}
      </div>
    </section>
  );
}

export function HomeTeamPreviewSection({
  representatives,
}: {
  representatives: ClubRepresentative[];
}) {
  const students = teamData.filter((m) => m.group === "Students in Charge");
  const byClub = new Map(representatives.map((r) => [r.club, r]));

  return (
    <section
      aria-labelledby="home-team-heading"
      className="relative z-10 border-t border-[var(--border-soft)] bg-[var(--night)] py-16 sm:py-20"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <p className="font-[family-name:var(--font-mono)] text-xs font-bold tracking-[0.2em] text-[var(--aqua)] uppercase">
              {siteConfig.presentedBy}
            </p>
            <h2 id="home-team-heading" className="text-display-md text-display-gradient mt-2">
              Meet Our Team
            </h2>
            <p className="mt-2 text-sm text-[var(--soft)] sm:text-base">
              Student coordinators and dedicated club representatives driving {BRAND.name}.
            </p>
          </div>
          <Link
            href="/team"
            className="inline-flex min-h-11 items-center gap-1.5 rounded-[var(--radius-pill)] border border-[var(--gold)]/45 px-4 py-2 text-xs font-extrabold text-[var(--gold)] hover:bg-[var(--surface)]"
          >
            <Users className="h-4 w-4" aria-hidden="true" />
            <span>Full Organising Team</span>
          </Link>
        </div>

        {/* Student Coordinators */}
        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          {students.map((coord) => (
            <Card
              key={coord.id}
              accentVar="var(--gold)"
              className="flex items-center gap-4 bg-[var(--surface-card)] p-5"
            >
              <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-full border border-[var(--gold)]/45 bg-[var(--night-deep)]">
                {coord.photoUrl ? (
                  <Image
                    src={coord.photoUrl}
                    alt={coord.name}
                    fill
                    sizes="64px"
                    className="object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center font-[family-name:var(--font-display)] text-lg font-black text-[var(--gold)]">
                    {coord.name
                      .split(/\s+/)
                      .slice(0, 2)
                      .map((w) => w[0])
                      .join("")}
                  </div>
                )}
              </div>
              <div className="min-w-0">
                <Badge tone="gold">Student Coordinator</Badge>
                <h3 className="mt-1.5 truncate font-[family-name:var(--font-display)] text-lg font-extrabold text-[var(--ivory)]">
                  {coord.name}
                </h3>
                <p className="text-xs text-[var(--soft)]">{siteConfig.presentedBy}</p>
              </div>
            </Card>
          ))}
        </div>

        {/* 9 Club Representatives Compact Grid */}
        <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {CLUB_NAMES.map((club) => {
            const rep = byClub.get(club);
            const name = rep?.name ?? "To be announced";
            const designation = rep?.designation ?? `${club} Club Representative`;
            const isTba = name.trim().toLowerCase() === "to be announced";

            return (
              <Link key={club} href="/team" className="group block rounded-[var(--radius-md)]">
                <Card className="flex items-center justify-between gap-3 bg-[var(--surface-card)] px-4 py-3 transition-colors group-hover:border-[var(--gold)]/55">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-extrabold tracking-wider text-[var(--rose)] uppercase">
                        {club}
                      </span>
                      {isTba ? <Badge tone="gold">TBA</Badge> : null}
                    </div>
                    <p className="mt-0.5 truncate text-sm font-bold text-[var(--ivory)]">{name}</p>
                    <p className="truncate text-[11px] text-[var(--dim)]">{designation}</p>
                  </div>
                  <ArrowRight className="h-4 w-4 shrink-0 text-[var(--dim)] group-hover:text-[var(--gold)]" aria-hidden="true" />
                </Card>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export function HomeAccommodationSection({
  config,
}: {
  config: AccommodationConfigData;
}) {
  return (
    <section
      aria-labelledby="home-accommodation-heading"
      className="cream-surface relative z-10 border-t border-[var(--ink)]/15 bg-[var(--cream)] py-16 text-[var(--ink)] sm:py-20"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-8">
        <Card
          accentVar="var(--maroon)"
          className="border-[var(--ink)]/15 bg-white/75 p-6 shadow-[var(--shadow-2)] sm:p-10"
        >
          <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
            <div className="space-y-4 lg:col-span-7">
              <div className="inline-flex items-center gap-2 text-xs font-extrabold tracking-widest text-[var(--maroon)] uppercase">
                <BedDouble className="h-4 w-4" aria-hidden="true" />
                <span>Outstation Participant Care</span>
              </div>
              <h2 id="home-accommodation-heading" className="text-display-md text-[var(--ink)]">
                Accommodation &amp; Stay Support
              </h2>
              <p className="text-sm leading-relaxed text-[var(--ink)]/85 sm:text-base">
                Visiting {siteConfig.collegeShort}, Madurai from outside campus? Reach our dedicated
                Accommodation Coordinator directly with your College Name, confirmed {BRAND.name}{" "}
                Registration ID, and arrival/departure dates.
              </p>

              <div className="grid gap-3 pt-1 sm:grid-cols-3">
                <div className="rounded-[var(--radius-md)] border border-[var(--ink)]/12 bg-[var(--cream)]/60 p-3">
                  <p className="text-[11px] font-bold text-[var(--ink)]/70 uppercase">Availability</p>
                  <p className="mt-0.5 text-xs font-extrabold text-[var(--ink)]">
                    {config.availabilityStatus ?? "To be announced"}
                  </p>
                </div>
                <div className="rounded-[var(--radius-md)] border border-[var(--ink)]/12 bg-[var(--cream)]/60 p-3">
                  <p className="text-[11px] font-bold text-[var(--ink)]/70 uppercase">Fees</p>
                  <p className="mt-0.5 text-xs font-extrabold text-[var(--ink)]">
                    {config.feeNote ?? "To be announced"}
                  </p>
                </div>
                <div className="rounded-[var(--radius-md)] border border-[var(--ink)]/12 bg-[var(--cream)]/60 p-3">
                  <p className="text-[11px] font-bold text-[var(--ink)]/70 uppercase">Check-In</p>
                  <p className="mt-0.5 text-xs font-extrabold text-[var(--ink)]">
                    {config.checkinTimings ?? "To be announced"}
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-4 rounded-[var(--radius-lg)] border border-[var(--maroon)]/20 bg-[var(--cream)] p-5 lg:col-span-5">
              <div>
                <p className="font-mono text-[11px] font-bold tracking-wider text-[var(--maroon)] uppercase">
                  Accommodation Coordinator
                </p>
                <p className="mt-1 font-[family-name:var(--font-display)] text-xl font-extrabold text-[var(--ink)]">
                  {config.coordinatorName}
                </p>
                <p className="font-mono text-sm font-bold text-[var(--ink)]/80">
                  {config.phoneDisplay}
                </p>
              </div>

              <div className="flex flex-wrap gap-2.5">
                <a
                  href={config.phoneTel}
                  className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-[var(--radius-pill)] bg-[var(--maroon)] px-4 py-2 text-xs font-extrabold text-[var(--cream)] shadow-xs hover:bg-[var(--maroon-bright)]"
                >
                  <Phone className="h-4 w-4" aria-hidden="true" />
                  <span>Call Coordinator</span>
                </a>
                <a
                  href={config.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-[var(--radius-pill)] border border-[var(--maroon)]/45 bg-white px-4 py-2 text-xs font-extrabold text-[var(--maroon)] hover:bg-[var(--maroon)]/10"
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  <span>WhatsApp</span>
                </a>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--ink)]/12 pt-3 text-xs font-bold">
                <Link href="/accommodation" className="text-[var(--maroon)] hover:underline">
                  Full Stay Instructions &rarr;
                </Link>
                <Link href="/hospitality" className="text-[var(--ink)]/80 hover:underline">
                  Arrival &amp; Campus Guide &rarr;
                </Link>
              </div>
            </div>
          </div>
        </Card>
      </div>
    </section>
  );
}

export function ConditionalSponsorsSection({
  verifiedAccreditations,
}: {
  verifiedAccreditations: AccreditationConfig[];
}) {
  if (sponsorsData.length === 0 && verifiedAccreditations.length === 0) {
    return null;
  }

  return (
    <section
      aria-labelledby="sponsors-home-heading"
      className="relative z-10 border-t border-[var(--border-soft)] bg-[var(--surface)] py-12"
    >
      <div className="mx-auto max-w-6xl space-y-8 px-4 sm:px-8">
        {sponsorsData.length > 0 ? (
          <div>
            <div className="flex items-center justify-between gap-4">
              <h2 id="sponsors-home-heading" className="text-display-md text-[var(--ivory)]">
                Official Sponsors &amp; Partners
              </h2>
              <Link href="/sponsors" className="text-xs font-bold text-[var(--gold)] hover:underline">
                View All Sponsors &rarr;
              </Link>
            </div>
            <div className="mt-6 grid gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {sponsorsData.map((sp) => (
                <Card key={sp.id} className="flex flex-col items-center justify-center p-5 text-center">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={sp.logoUrl} alt={sp.name} className="h-12 w-auto object-contain" />
                  <p className="mt-3 text-sm font-bold text-[var(--ivory)]">{sp.name}</p>
                  <p className="text-[11px] text-[var(--gold)] uppercase">{sp.tier}</p>
                </Card>
              ))}
            </div>
          </div>
        ) : null}

        {verifiedAccreditations.length > 0 ? (
          <div className="rounded-[var(--radius-lg)] bg-[var(--ivory)] p-6 text-[var(--ink)]">
            <h2
              id={sponsorsData.length === 0 ? "sponsors-home-heading" : undefined}
              className="text-center font-[family-name:var(--font-display)] text-xs font-extrabold tracking-widest uppercase"
            >
              {siteConfig.college} — Institutional Accreditations
            </h2>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-4">
              {verifiedAccreditations.map((acc) => (
                <div
                  key={acc.id}
                  className="flex items-center gap-3 rounded-[var(--radius-md)] border border-[var(--ink)]/12 bg-white px-4 py-2 shadow-xs"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={acc.logo} alt={acc.title} className="h-8 w-auto" />
                  <div className="text-xs">
                    <p className="font-bold text-[var(--ink)]">{acc.title}</p>
                    {acc.subtitle ? <p className="text-[var(--ink)]/75">{acc.subtitle}</p> : null}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
}
