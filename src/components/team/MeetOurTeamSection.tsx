import Image from "next/image";
import { Users } from "lucide-react";
import { Badge, Card } from "@/components/ui";
import { CLUB_NAMES, type ClubRepresentative } from "@/data/team";

function getClubInitials(club: string, name: string): string {
  const isTba = name.trim().toLowerCase() === "to be announced";
  const source = isTba ? club : name;
  const words = source.trim().split(/\s+/).filter(Boolean);
  if (words.length === 1) return words[0]!.slice(0, 2).toUpperCase();
  return `${words[0]?.[0] ?? ""}${words[1]?.[0] ?? ""}`.toUpperCase();
}

export function MeetOurTeamSection({
  representatives,
}: {
  representatives: ClubRepresentative[];
}) {
  const byClub = new Map<string, ClubRepresentative>();
  for (const rep of representatives) {
    if (!byClub.has(rep.club)) {
      byClub.set(rep.club, rep);
    }
  }

  const normalizedList: ClubRepresentative[] = CLUB_NAMES.map((club, idx) => {
    const existing = byClub.get(club);
    if (existing) return existing;
    return {
      id: idx + 1,
      club,
      name: "To be announced",
      designation: `${club} Club Representative`,
      photoUrl: null,
      displayOrder: idx + 1,
      active: true,
    };
  }).sort((a, b) => a.displayOrder - b.displayOrder || a.club.localeCompare(b.club));

  return (
    <section aria-labelledby="meet-our-team-heading" className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2
            id="meet-our-team-heading"
            className="font-[family-name:var(--font-display)] text-2xl font-extrabold text-[var(--text)]"
          >
            Meet Our Team — Club Representatives
          </h2>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            One dedicated student representative for each of the 9 TCE · Shristhi Cultural Association clubs.
          </p>
        </div>
        <Badge tone="gold">{normalizedList.length} Clubs</Badge>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {normalizedList.map((rep) => {
          const isTba = rep.name.trim().toLowerCase() === "to be announced";
          const initials = getClubInitials(rep.club, rep.name);
          const photoSrc = rep.photoUrl?.trim() || null;

          return (
            <Card
              key={rep.club}
              className="flex h-full flex-col overflow-hidden bg-[var(--surface-card)] p-4 transition-transform duration-200 hover:-translate-y-0.5"
            >
              <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[var(--radius-md)] border border-[var(--border-strong)]/15 bg-[var(--bg-alt)]">
                {photoSrc ? (
                  <Image
                    src={photoSrc}
                    alt={`${rep.name} — ${rep.club} Representative`}
                    fill
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                    className="object-cover"
                    unoptimized={!photoSrc.startsWith("/")}
                  />
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-[var(--bg-elevated)] to-[var(--bg)] text-[var(--amber)]">
                    <span className="flex h-14 w-14 items-center justify-center rounded-full border border-[var(--amber)]/35 bg-[var(--amber)]/10 font-[family-name:var(--font-display)] text-lg font-black">
                      {initials}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold tracking-wider text-[var(--text-muted)] uppercase">
                      <Users className="h-3 w-3" aria-hidden="true" />
                      {rep.club}
                    </span>
                  </div>
                )}
              </div>

              <div className="mt-4 flex flex-1 flex-col justify-between gap-2">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <Badge tone="magenta">{rep.club}</Badge>
                    {isTba ? <Badge tone="gold">TBA</Badge> : null}
                  </div>
                  <h3 className="mt-2 font-[family-name:var(--font-display)] text-lg font-extrabold text-[var(--text)]">
                    {rep.name}
                  </h3>
                  <p className="text-sm text-[var(--text-muted)]">{rep.designation}</p>
                </div>
              </div>
            </Card>
          );
        })}
      </div>
    </section>
  );
}
