import Link from "next/link";
import { ArrowRight, BookOpen, Camera, Drama, Flame, Mic2, Palette, Sparkles, Trophy } from "lucide-react";
import { Badge, Card } from "@/components/ui";
import { CLUB_NAMES, type ClubName } from "@/data/team";
import type { PublicEventItem } from "@/lib/public-data";

const CLUB_META: Record<
  ClubName,
  {
    accent: string;
    gradient: string;
    tagline: string;
    icon: "music" | "dance" | "drama" | "palette" | "camera" | "quiz" | "book" | "tamil" | "art";
  }
> = {
  Dance: {
    accent: "var(--rose)",
    gradient: "from-[#7A1020]/45 via-[#B3202F]/20 to-transparent",
    tagline: "Classical, folk & high-voltage contemporary choreography",
    icon: "dance",
  },
  Music: {
    accent: "var(--gold)",
    gradient: "from-[#E39A2D]/35 via-[#F5B642]/15 to-transparent",
    tagline: "Solo vocals, harmony ensembles & live instrumental showcases",
    icon: "music",
  },
  Drama: {
    accent: "var(--amber)",
    gradient: "from-[#E39A2D]/30 via-[#B3202F]/20 to-transparent",
    tagline: "Monoact, street play & non-verbal mime storytelling",
    icon: "drama",
  },
  "Fine Arts": {
    accent: "var(--leaf)",
    gradient: "from-[#A7B85A]/25 via-[#4FB6B0]/15 to-transparent",
    tagline: "Face painting, wall art, paper couture & visual craft",
    icon: "palette",
  },
  "Visual Arts": {
    accent: "var(--orchid)",
    gradient: "from-[#B58CE6]/25 via-[#E85A6B]/15 to-transparent",
    tagline: "Mirror art, symmetry & cinematic visual narratives",
    icon: "art",
  },
  Photons: {
    accent: "var(--teal)",
    gradient: "from-[#4FB6B0]/25 via-[#38BDF8]/15 to-transparent",
    tagline: "Visual storytelling through photography & short-reel framing",
    icon: "camera",
  },
  English: {
    accent: "var(--gold)",
    gradient: "from-[#F5B642]/25 via-[#7A1020]/20 to-transparent",
    tagline: "Timed wordplay, puzzles & fast literary relay rounds",
    icon: "book",
  },
  Tamil: {
    accent: "var(--rose)",
    gradient: "from-[#E85A6B]/30 via-[#E39A2D]/15 to-transparent",
    tagline: "தமிழ் சொற்போர், கவிப்போமா, நற்றமிழ் & மரபு விளையாட்டு",
    icon: "tamil",
  },
  Quizzard: {
    accent: "var(--orchid)",
    gradient: "from-[#B58CE6]/30 via-[#4FB6B0]/15 to-transparent",
    tagline: "Multi-round lateral trivia, logic & audio-visual connect quizzes",
    icon: "quiz",
  },
};

function renderClubIcon(icon: (typeof CLUB_META)[ClubName]["icon"]) {
  switch (icon) {
    case "music":
      return <Mic2 className="h-5 w-5" aria-hidden="true" />;
    case "dance":
      return <Flame className="h-5 w-5" aria-hidden="true" />;
    case "drama":
      return <Drama className="h-5 w-5" aria-hidden="true" />;
    case "palette":
    case "art":
      return <Palette className="h-5 w-5" aria-hidden="true" />;
    case "camera":
      return <Camera className="h-5 w-5" aria-hidden="true" />;
    case "quiz":
      return <Trophy className="h-5 w-5" aria-hidden="true" />;
    case "book":
    case "tamil":
      return <BookOpen className="h-5 w-5" aria-hidden="true" />;
    default:
      return <Sparkles className="h-5 w-5" aria-hidden="true" />;
  }
}

export function HomepageClubsSection({ events }: { events: PublicEventItem[] }) {
  return (
    <section
      aria-labelledby="clubs-heading"
      className="relative z-10 border-t border-[var(--border-soft)] bg-[var(--night)] py-16 sm:py-20"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <p className="font-[family-name:var(--font-mono)] text-xs font-bold tracking-[0.2em] text-[var(--gold)] uppercase">
              TCE · Shristhi Clubs · 9 Wings
            </p>
            <h2 id="clubs-heading" className="text-display-md text-display-gradient mt-2">
              Explore Events by Club
            </h2>
            <p className="mt-2 text-sm text-[var(--soft)] sm:text-base">
              Pick a club to filter live schedules, team formats, rulebooks, and open competitions.
            </p>
          </div>
          <Link
            href="/events"
            className="inline-flex min-h-11 items-center gap-1.5 rounded-[var(--radius-pill)] border border-[var(--gold)]/45 px-4 py-2 text-xs font-extrabold text-[var(--gold)] transition-colors hover:bg-[var(--raised)]"
          >
            <span>Open Interactive Filters</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {CLUB_NAMES.map((club) => {
            const meta = CLUB_META[club];
            const clubEvents = events.filter(
              (ev) => (ev.club ?? "").toLowerCase() === club.toLowerCase()
            );

            return (
              <Link
                key={club}
                href={`/events?club=${encodeURIComponent(club)}&tab=results`}
                className="group block rounded-[var(--radius-lg)] focus-visible:outline-offset-4"
              >
                <Card
                  interactive
                  accentVar={meta.accent}
                  className="relative flex h-full flex-col justify-between overflow-hidden bg-[var(--surface-card)] p-5 transition-transform duration-200 group-hover:-translate-y-0.5"
                >
                  <div
                    aria-hidden="true"
                    className={`pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-b ${meta.gradient} opacity-80 transition-opacity group-hover:opacity-100`}
                  />
                  <div className="relative z-10">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        style={{ color: meta.accent }}
                        className="inline-flex h-10 w-10 items-center justify-center rounded-[var(--radius-md)] border border-[var(--border-strong)]/35 bg-[var(--night-deep)]/85"
                      >
                        {renderClubIcon(meta.icon)}
                      </span>
                      <Badge tone="paper">
                        {clubEvents.length} {clubEvents.length === 1 ? "Competition" : "Competitions"}
                      </Badge>
                    </div>

                    <h3 className="mt-4 font-[family-name:var(--font-display)] text-lg font-extrabold text-[var(--ivory)] group-hover:text-[var(--gold)]">
                      {club}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-[var(--soft)]">
                      {meta.tagline}
                    </p>
                  </div>

                  <div className="relative z-10 mt-4 border-t border-[var(--border-soft)] pt-3">
                    {clubEvents.length > 0 ? (
                      <p className="line-clamp-1 text-[11px] font-medium text-[var(--dim)]">
                        {clubEvents.map((e) => e.title).join(" · ")}
                      </p>
                    ) : (
                      <p className="text-[11px] font-medium text-[var(--dim)]">
                        Browse club schedule &amp; updates
                      </p>
                    )}
                    <span className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-[var(--amber)] group-hover:text-[var(--gold)] group-hover:underline">
                      <span>View {club} Events</span>
                      <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                    </span>
                  </div>
                </Card>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
