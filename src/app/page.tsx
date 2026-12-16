import type { Metadata } from "next";
import Link from "next/link";
import QRCode from "qrcode";
import {
  ArrowRight,
  BookOpen,
  Calendar,
  FileCheck2,
  HelpCircle,
  Mail,
  MapPin,
  Phone,
  Sparkles,
  User,
  Users,
} from "lucide-react";
import {
  BrandWordmark,
  FolkBorder,
  InstagramIcon,
  PaintBlob,
  TceLogo,
  TornEdge,
  TracesWordmark,
} from "@/components/graphics";
import { AddFestivalCalendarButton } from "@/components/home/AddFestivalCalendarButton";
import { HeroIntro } from "@/components/home/HeroIntro";
import { HighlightsCarousel } from "@/components/home/HighlightsCarousel";
import { HomepageClubsSection } from "@/components/home/HomepageClubsSection";
import {
  CampusVenuesPreviewSection,
  ConditionalSponsorsSection,
  HomeAccommodationSection,
  HomeTeamPreviewSection,
  LeaderboardPreviewSection,
  ParticipatingCollegesSection,
} from "@/components/home/HomepageDiscoverySections";
import { LiveFestModeStrip } from "@/components/home/LiveFestModeStrip";
import { PawTraceGate } from "@/components/home/PawTraceGate";
import { JsonLd } from "@/components/seo/JsonLd";
import {
  Accordion,
  Badge,
  Card,
  CopyButton,
  Countdown,
  EmailAddress,
  QRCard,
  RegistrationQrCard,
  Ribbon,
} from "@/components/ui";
import { buildFeeShortLine, REGISTRATION_FEE_DISPLAY } from "@/config/pricing";
import {
  formatCategoryList,
  getVerifiedAccreditations,
  isRegistrationClosed,
  siteConfig,
} from "@/config/site";
import { DESIGN_PALETTE } from "@/lib/contrast";
import { getEnv } from "@/lib/env";
import { getFeatureFlags } from "@/lib/flags";
import { loadLeaderboardPayload } from "@/lib/leaderboard";
import { computeLiveScheduleWindows } from "@/lib/live-mode";
import { computePrizePoolSummary, formatEventPrizeSummary } from "@/lib/prizes";
import {
  loadAccommodationConfig,
  loadClubRepresentatives,
  loadParticipatingColleges,
  loadPublicEvents,
  loadPublicFaqs,
  loadPublicSchedules,
  loadPublicVenues,
  loadPublishedAnnouncements,
  type PublicEventItem,
} from "@/lib/public-data";
import {
  buildFestivalEventJsonLd,
  buildOrganizationJsonLd,
  buildPageMetadata,
} from "@/lib/seo";

const HERO_EMBERS = [
  { left: "8%", top: "18%", delay: "0s", color: "var(--rose)" },
  { left: "16%", top: "68%", delay: "0.9s", color: "var(--gold)" },
  { left: "23%", top: "36%", delay: "1.8s", color: "var(--amber)" },
  { left: "40%", top: "14%", delay: "0.4s", color: "var(--gold)" },
  { left: "58%", top: "22%", delay: "2.1s", color: "var(--rose)" },
  { left: "66%", top: "64%", delay: "0.7s", color: "var(--cream)" },
  { left: "82%", top: "48%", delay: "2.6s", color: "var(--gold)" },
  { left: "89%", top: "78%", delay: "1.1s", color: "var(--amber)" },
  { left: "12%", top: "48%", delay: "1.9s", color: "var(--rose)" },
  { left: "74%", top: "16%", delay: "1.6s", color: "var(--maroon-bright)" },
];

const FEATURED_SLUGS = [
  "dynamix",
  "solo-singing",
  "taletrix",
  "face-painting",
  "kaviarangam",
  "connect-x",
] as const;

function pickFeaturedCompetitions(events: PublicEventItem[]): PublicEventItem[] {
  const bySlug = new Map(events.map((ev) => [ev.slug, ev]));
  const picked: PublicEventItem[] = [];
  const used = new Set<string>();

  for (const slug of FEATURED_SLUGS) {
    const match = bySlug.get(slug);
    if (match) {
      picked.push(match);
      used.add(match.slug);
    }
  }
  for (const ev of events) {
    if (picked.length >= 6) break;
    if (!used.has(ev.slug)) {
      picked.push(ev);
      used.add(ev.slug);
    }
  }
  return picked;
}

export const dynamic = "force-dynamic";

export const metadata: Metadata = buildPageMetadata({
  title: `${siteConfig.name} — ${siteConfig.descriptor}`,
  description: `${siteConfig.presentedBy} presents ${siteConfig.name} — ${siteConfig.subtitle} at ${siteConfig.venue} on ${siteConfig.dates.display}. ${siteConfig.tagline}.`,
  path: "/",
  useDefaultTitle: true,
});

export default async function HomePage() {
  const flags = getFeatureFlags();
  const env = getEnv();
  const minColleges = env.PARTICIPANTS_SECTION_MIN;
  const now = new Date();
  const closed = isRegistrationClosed(now);
  const daysLeftToDeadline = Math.max(
    0,
    Math.ceil((Date.parse(siteConfig.registrationDeadline.iso) - now.getTime()) / 86_400_000)
  );
  const verifiedAccreditations = getVerifiedAccreditations();

  const [
    publicEvents,
    publicSchedules,
    activeAnnouncements,
    participatingColleges,
    publicFaqs,
    publicVenues,
    leaderboardPayload,
    clubRepresentatives,
    accommodationConfig,
  ] = await Promise.all([
    loadPublicEvents(),
    flags.liveMode ? loadPublicSchedules() : Promise.resolve([]),
    loadPublishedAnnouncements(),
    loadParticipatingColleges(),
    loadPublicFaqs(flags.gstInclusive),
    loadPublicVenues(),
    loadLeaderboardPayload(),
    loadClubRepresentatives(),
    loadAccommodationConfig(),
  ]);

  const liveWindow = flags.liveMode
    ? computeLiveScheduleWindows(publicSchedules, now)
    : null;
  const prizeSummary = computePrizePoolSummary(publicEvents);
  const featuredEvents = pickFeaturedCompetitions(publicEvents);

  const categoryCounts: Record<string, number> = {};
  const categoryBySlug = new Map(siteConfig.categories.map((cat) => [cat.slug, cat]));
  for (const cat of siteConfig.categories) {
    categoryCounts[cat.slug] = 0;
  }
  for (const ev of publicEvents) {
    categoryCounts[ev.categorySlug] = (categoryCounts[ev.categorySlug] ?? 0) + 1;
  }

  const qrOpts = {
    errorCorrectionLevel: "Q" as const,
    margin: 1,
    width: 180,
    color: { dark: DESIGN_PALETTE.ink, light: DESIGN_PALETTE.white },
  };
  const registerQrTarget = siteConfig.urls.qrRegistration;
  const rulebookQrDataUrl = siteConfig.urls.rulebook
    ? await QRCode.toDataURL(siteConfig.urls.rulebook, qrOpts)
    : null;

  return (
    <>
      <JsonLd data={buildOrganizationJsonLd()} />
      <JsonLd data={buildFestivalEventJsonLd()} />

      <PawTraceGate />

      <main className="relative overflow-hidden bg-[var(--bg)] text-[var(--text-body)]">
        {/* Subtle Folk Frame Borders on Large Screens */}
        <div className="pointer-events-none fixed inset-y-0 left-0 z-[var(--z-base)] hidden md:block">
          <FolkBorder side="left" />
        </div>
        <div className="pointer-events-none fixed inset-y-0 right-0 z-[var(--z-base)] hidden md:block">
          <FolkBorder side="right" />
        </div>

        {/* Live Event-Day Mode (active during 23-24 Jan 2027 IST or ENABLE_LIVE_MODE=true) */}
        {liveWindow ? (
          <LiveFestModeStrip liveWindow={liveWindow} announcements={activeAnnouncements} />
        ) : null}

        {/* ================================================================
            1. HERO SECTION — Balanced Dark-Gold Stage & Original TRACES Logo
            ================================================================ */}
        <section
          data-hero-trace-zone="true"
          className="relative z-10 flex min-h-[calc(100svh-5.75rem)] flex-col items-center justify-center overflow-hidden bg-[var(--night)] px-4 pt-5 pb-20 text-center text-[var(--ivory)] sm:px-8 sm:py-14"
        >
          {/* Ambient Temple Wash + Kolam Geometry + Subtle Warm Grain */}
          <div
            aria-hidden="true"
            style={{ backgroundImage: "var(--wash-hero)" }}
            className="pointer-events-none absolute inset-0"
          />
          <div
            aria-hidden="true"
            className="temple-pattern pointer-events-none absolute inset-0"
          />
          <div
            aria-hidden="true"
            style={{
              background:
                "radial-gradient(circle at 50% 44%, rgba(232, 90, 107, 0.16), rgba(56, 189, 248, 0.08) 38%, transparent 66%)",
            }}
            className="pointer-events-none absolute inset-0"
          />

          {/* Subtle Atmospheric Embers */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
            {HERO_EMBERS.map((ember, idx) => (
              <span
                key={idx}
                style={{
                  left: ember.left,
                  top: ember.top,
                  animationDelay: ember.delay,
                  backgroundColor: ember.color,
                }}
                className="animate-ember absolute h-1.5 w-1.5 rounded-full opacity-55"
              />
            ))}
          </div>

          <div className="relative z-10 mx-auto flex w-full max-w-5xl flex-col items-center">
            {/* Compact Institutional Crest Line (TCE Logo + Association) */}
            <div className="inline-flex max-w-full flex-wrap items-center justify-center gap-2 rounded-[var(--radius-pill)] border border-[var(--gold)]/30 bg-[var(--surface)]/90 px-3 py-1 shadow-[var(--shadow-1)] backdrop-blur-xs sm:gap-3 sm:px-4 sm:py-1.5">
              <TceLogo size="sm" surface="pill" priority />
              <div className="text-center leading-tight sm:text-left">
                <p className="font-[family-name:var(--font-mono)] text-[10px] font-bold tracking-wider text-[var(--gold)] uppercase sm:text-[11px]">
                  {siteConfig.presentedBy}
                </p>
                <p className="text-[10px] font-medium text-[var(--soft)] sm:text-[11px]">
                  {siteConfig.college} (Since {siteConfig.since}) · Madurai
                </p>
              </div>
            </div>

            {/* Central Colourful TRACES Logo + Italic Title */}
            <div className="mt-3 w-full max-w-[260px] px-2 sm:mt-5 sm:max-w-xl">
              <HeroIntro>
                <div className="drop-shadow-[0_14px_34px_rgba(245,182,66,0.18)]">
                  <TracesWordmark priority brandWordmark={flags.brandWordmark} />
                </div>
              </HeroIntro>
            </div>

            <div className="mt-2 flex flex-wrap items-center justify-center gap-2.5">
              <BrandWordmark size="lg" tone="gold" />
              <span aria-hidden="true" className="text-[var(--gold)]/55">·</span>
              <span className="font-[family-name:var(--font-script)] text-xl text-[var(--cream)] sm:text-2xl">
                {siteConfig.tagline}
              </span>
            </div>

            <h1 className="sr-only">
              {siteConfig.name} — {siteConfig.descriptor} by {siteConfig.presentedBy} at{" "}
              {siteConfig.college}
            </h1>
            <p className="mt-2 max-w-2xl text-xs font-semibold tracking-[0.18em] text-[var(--soft)] uppercase sm:text-sm">
              {siteConfig.subtitle} · {publicEvents.length} Competitions Across{" "}
              {siteConfig.categories.length} Clusters
            </p>

            {/* Concise Date / Venue / Fee Metadata Pill Strip */}
            <div className="mt-5 flex max-w-full flex-wrap items-center justify-center gap-2.5 sm:gap-3">
              <div className="inline-flex items-center gap-2 rounded-[var(--radius-pill)] border border-[var(--border-strong)]/40 bg-[var(--surface)]/95 px-4 py-2 text-xs font-bold text-[var(--ivory)] sm:text-sm">
                <Calendar className="h-4 w-4 shrink-0 text-[var(--aqua)]" aria-hidden="true" />
                <span>{siteConfig.dates.display}</span>
              </div>
              <div className="inline-flex items-center gap-2 rounded-[var(--radius-pill)] border border-[var(--border-strong)]/40 bg-[var(--surface)]/95 px-4 py-2 text-xs font-bold text-[var(--ivory)] sm:text-sm">
                <MapPin className="h-4 w-4 shrink-0 text-[var(--rose)]" aria-hidden="true" />
                <span>{siteConfig.venueFull}</span>
              </div>
              <div className="inline-flex items-center gap-2 rounded-[var(--radius-pill)] border border-[var(--gold)]/45 bg-[var(--maroon)]/45 px-4 py-2 text-xs font-extrabold text-[var(--gold)] sm:text-sm">
                <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{REGISTRATION_FEE_DISPLAY} · Max 4 Events</span>
              </div>
            </div>

            {/* Two Primary Contrasting CTAs */}
            <div className="mt-7 flex flex-wrap items-center justify-center gap-3.5 sm:gap-4">
              {!closed ? (
                <Link
                  href="/register"
                  style={{ backgroundImage: "var(--gradient-ember)" }}
                  className="inline-flex min-h-12 items-center gap-2 rounded-[var(--radius-pill)] px-8 py-3 text-sm font-extrabold tracking-wide text-[var(--night)] shadow-[var(--glow-ember)] transition-transform duration-150 hover:-translate-y-0.5 sm:text-base"
                >
                  <span>REGISTER NOW</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              ) : null}
              <Link
                href="/events"
                className="inline-flex min-h-12 items-center gap-2 rounded-[var(--radius-pill)] border-[1.5px] border-[var(--gold)]/70 bg-[var(--surface)]/80 px-7 py-3 text-sm font-extrabold tracking-wide text-[var(--ivory)] transition-all duration-150 hover:-translate-y-0.5 hover:border-[var(--gold)] hover:bg-[var(--raised)] hover:text-[var(--gold)] sm:text-base"
              >
                <span>EXPLORE EVENTS</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>

            {/* Secondary Discreet Schedule & Calendar Row */}
            <div className="mt-5 flex flex-wrap items-center justify-center gap-4 text-xs text-[var(--soft)]">
              <Link
                href="/schedule"
                className="font-semibold text-[var(--aqua)] hover:text-[var(--gold)] hover:underline"
              >
                Day 1 &amp; Day 2 Schedule &rarr;
              </Link>
              <span aria-hidden="true" className="text-[var(--dim)]">·</span>
              <AddFestivalCalendarButton size="md" variant="ghost" />
            </div>
          </div>
        </section>

        <div className="festival-divider" />

        {/* ================================================================
            2. FEST COUNTDOWN & KEY HIGHLIGHTS BAND
            ================================================================ */}
        <section
          aria-labelledby="countdown-heading"
          className="relative z-10 border-b border-[var(--border-soft)] bg-[var(--night-deep)] py-10 sm:py-12"
        >
          <div className="mx-auto grid max-w-6xl gap-6 px-4 sm:px-8 lg:grid-cols-12 lg:items-center">
            <div className="space-y-2 text-center lg:col-span-5 lg:text-left">
              <p className="font-[family-name:var(--font-mono)] text-xs font-bold tracking-[0.2em] text-[var(--gold)] uppercase">
                Countdown to Inauguration
              </p>
              <h2 id="countdown-heading" className="text-display-md text-[var(--ivory)]">
                {siteConfig.dates.display}
              </h2>
              <div className="pt-1">
                <Ribbon>
                  {closed ? (
                    <span className="font-extrabold text-[var(--cream)]">
                      Registrations Closed ({siteConfig.registrationDeadline.display})
                    </span>
                  ) : (
                    <>
                      <span className="text-[var(--cream)]">Deadline:</span>
                      <span className="font-extrabold text-[var(--gold)]">
                        {siteConfig.registrationDeadline.display} ({daysLeftToDeadline}{" "}
                        {daysLeftToDeadline === 1 ? "day" : "days"} left)
                      </span>
                    </>
                  )}
                </Ribbon>
              </div>
            </div>

            <div className="flex flex-col items-center gap-5 lg:col-span-7 lg:items-end">
              <Countdown
                targetIso={siteConfig.dates.startIso}
                endIso={siteConfig.dates.endIso}
                initialNowMs={now.getTime()}
              />
              <div className="grid w-full grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-[var(--radius-md)] border border-[var(--border-soft)] bg-[var(--surface)] px-3.5 py-2.5 text-center">
                  <p className="font-[family-name:var(--font-display)] text-lg font-extrabold text-[var(--gold)]">
                    2 Days
                  </p>
                  <p className="text-[11px] text-[var(--soft)]">Intercollegiate</p>
                </div>
                <div className="rounded-[var(--radius-md)] border border-[var(--border-soft)] bg-[var(--surface)] px-3.5 py-2.5 text-center">
                  <p className="font-[family-name:var(--font-display)] text-lg font-extrabold text-[var(--rose)]">
                    {siteConfig.categories.length} Clusters
                  </p>
                  <p className="text-[11px] text-[var(--soft)]">9 Clubs</p>
                </div>
                <div className="rounded-[var(--radius-md)] border border-[var(--border-soft)] bg-[var(--surface)] px-3.5 py-2.5 text-center">
                  <p className="font-[family-name:var(--font-display)] text-lg font-extrabold text-[var(--aqua)]">
                    {publicEvents.length}
                  </p>
                  <p className="text-[11px] text-[var(--soft)]">Competitions</p>
                </div>
                <div className="rounded-[var(--radius-md)] border border-[var(--border-soft)] bg-[var(--surface)] px-3.5 py-2.5 text-center">
                  <p className="font-[family-name:var(--font-display)] text-base font-extrabold text-[var(--ivory)]">
                    {prizeSummary.totalInr > 0 ? prizeSummary.shortLabel : "TBA"}
                  </p>
                  <p className="text-[11px] text-[var(--soft)]">Prize Pool</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ================================================================
            3. FEATURED COMPETITIONS (DB-Backed)
            ================================================================ */}
        <section
          aria-labelledby="featured-events-heading"
          className="relative z-10 bg-[var(--surface)] py-16 sm:py-20"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-8">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="max-w-2xl">
                <p className="font-[family-name:var(--font-mono)] text-xs font-bold tracking-[0.2em] text-[var(--magenta-text)] uppercase">
                  Curated Stage Spotlight
                </p>
                <h2 id="featured-events-heading" className="text-display-md text-display-gradient mt-2">
                  Featured Competitions
                </h2>
                <p className="mt-2 text-sm text-[var(--soft)] sm:text-base">
                  Flagship competitions across dance, music, theatre, fine arts, Tamil oratory, and quizzes.
                </p>
              </div>
              <Link
                href="/events"
                className="inline-flex min-h-11 items-center gap-1.5 rounded-[var(--radius-pill)] bg-[var(--maroon)] px-5 py-2 text-xs font-extrabold text-[var(--cream)] transition-colors hover:bg-[var(--maroon-bright)]"
              >
                <span>View All {publicEvents.length} Events</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>

            <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {featuredEvents.map((ev) => {
                const cat = categoryBySlug.get(ev.categorySlug);
                const classification =
                  ev.mode === "solo"
                    ? "Individual"
                    : ev.mode === "team"
                      ? `Group · ${ev.teamSize.min}–${ev.teamSize.max}`
                      : `Solo / Group · ${ev.teamSize.min}–${ev.teamSize.max}`;

                return (
                  <Card
                    key={ev.slug}
                    interactive
                    accentVar={cat?.cssVar ?? "var(--gold)"}
                    className="group flex h-full flex-col justify-between bg-[var(--night-deep)] p-5 transition-transform duration-200 hover:-translate-y-0.5"
                  >
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <Badge tone="magenta">{ev.club ?? cat?.shortName ?? "Competition"}</Badge>
                        <span className="inline-flex items-center gap-1 font-mono text-[11px] font-bold text-[var(--gold)]">
                          {ev.mode === "solo" ? (
                            <User className="h-3.5 w-3.5" aria-hidden="true" />
                          ) : (
                            <Users className="h-3.5 w-3.5" aria-hidden="true" />
                          )}
                          {classification}
                        </span>
                      </div>

                      <h3 className="mt-3 font-[family-name:var(--font-display)] text-xl font-extrabold text-[var(--ivory)] group-hover:text-[var(--gold)]">
                        {ev.title}
                      </h3>
                      <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[var(--soft)]">
                        {ev.tagline}
                      </p>

                      <div className="mt-4 space-y-1.5 text-xs text-[var(--dim)]">
                        <p className="flex items-center gap-1.5">
                          <Calendar className="h-3.5 w-3.5 text-[var(--aqua)]" aria-hidden="true" />
                          <span>
                            Day {ev.day}
                            {ev.timeDisplay ? ` · ${ev.timeDisplay}` : ""}
                          </span>
                        </p>
                        <p className="flex items-center gap-1.5">
                          <MapPin className="h-3.5 w-3.5 text-[var(--rose)]" aria-hidden="true" />
                          <span>{ev.venue ?? "TCE Campus"}</span>
                        </p>
                        <p className="font-semibold text-[var(--gold)]">
                          {formatEventPrizeSummary(ev)}
                        </p>
                      </div>
                    </div>

                    <div className="mt-5 flex items-center justify-between gap-3 border-t border-[var(--border-soft)] pt-4">
                      <Link
                        href={`/events/${ev.slug}`}
                        className="inline-flex min-h-10 items-center gap-1 text-xs font-bold text-[var(--aqua)] hover:text-[var(--gold)] hover:underline"
                      >
                        <span>Details &amp; Rulebook</span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                      {ev.rulebooks?.[0]?.url ? (
                        <a
                          href={ev.rulebooks[0].url}
                          download
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-9 items-center gap-1 rounded-[var(--radius-pill)] border border-[var(--border-strong)]/40 px-3 py-1 text-[11px] font-bold text-[var(--ivory)] hover:border-[var(--gold)] hover:text-[var(--gold)]"
                        >
                          <BookOpen className="h-3 w-3" aria-hidden="true" />
                          <span>PDF</span>
                        </a>
                      ) : null}
                    </div>
                  </Card>
                );
              })}
            </div>

            {/* 5 Cultural Clusters Strip */}
            <div className="mt-12 border-t border-[var(--border-soft)] pt-10">
              <p className="font-[family-name:var(--font-mono)] text-xs font-bold tracking-[0.2em] text-[var(--aqua)] uppercase">
                5 Cultural Clusters
              </p>
              <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
                {siteConfig.categories.map((category) => {
                  const count = categoryCounts[category.slug] ?? 0;
                  return (
                    <Link
                      key={category.id}
                      href={`/events/${category.slug}`}
                      className="group block rounded-[var(--radius-lg)]"
                    >
                      <Card
                        interactive
                        accentVar={category.cssVar}
                        className="flex h-full flex-col items-center p-4 text-center"
                      >
                        <PaintBlob
                          colorToken={category.colorToken}
                          iconName={category.iconName}
                          size="sm"
                        />
                        <Badge tone="paper" className="mt-2.5">
                          {count} {count === 1 ? "event" : "events"}
                        </Badge>
                        <h3 className="mt-2 font-[family-name:var(--font-display)] text-base font-extrabold text-[var(--ivory)] group-hover:text-[var(--gold)]">
                          {category.shortName}
                        </h3>
                        <p className="mt-1 line-clamp-2 text-xs text-[var(--soft)]">
                          {category.tagline}
                        </p>
                      </Card>
                    </Link>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* ================================================================
            4. EXPLORE EVENTS BY CLUB (All 9 Official Shristhi Clubs)
            ================================================================ */}
        <HomepageClubsSection events={publicEvents} />

        <TornEdge fill="var(--cream)" />

        {/* ================================================================
            5. WHAT AWAITS YOU (Highlights, About, SDGs & Quick Access)
            ================================================================ */}
        <section
          id="about-fest"
          aria-labelledby="what-awaits-heading"
          className="cream-surface relative z-10 bg-[var(--cream)] py-16 text-[var(--ink)] sm:py-20"
        >
          <div className="mx-auto max-w-6xl space-y-12 px-4 sm:px-8">
            <div className="mx-auto max-w-3xl text-center">
              <p className="font-[family-name:var(--font-mono)] text-xs font-bold tracking-[0.22em] text-[var(--maroon)] uppercase">
                {siteConfig.presentedBy} · {siteConfig.collegeShort} Madurai
              </p>
              <h2 id="what-awaits-heading" className="text-display-lg mt-2 text-[var(--ink)]">
                What Awaits You at {siteConfig.name}
              </h2>
              <p className="mt-4 text-base leading-relaxed text-[var(--ink)]/85 sm:text-lg">
                Hosted at {siteConfig.college} (Since {siteConfig.since}), {siteConfig.name} unites
                intercollegiate talent across {formatCategoryList()}—alongside main-stage proshows,
                transparent judging, and student-led hospitality.
              </p>
            </div>

            {/* Interactive Festival Highlights Carousel (Dark Spotlight Frame inside Cream Band) */}
            <div className="dark-surface rounded-[var(--radius-xl)] border border-[var(--ink)]/20 bg-[var(--night)] p-5 text-[var(--ivory)] shadow-[var(--shadow-3)] sm:p-8">
              <HighlightsCarousel
                enableRegistration={flags.newRegistration}
                categoryCounts={categoryCounts}
              />
            </div>

            {/* Quick Access Grid: Registration QR + Rulebooks/Acknowledgements + SDGs */}
            <div className="grid gap-6 lg:grid-cols-12">
              <div className="flex justify-center lg:col-span-4">
                <RegistrationQrCard
                  value={registerQrTarget}
                  caption="SCAN TO REGISTER"
                  className="w-full max-w-xs"
                />
              </div>

              <div className="grid gap-5 lg:col-span-8">
                <Card
                  accentVar="var(--maroon)"
                  className="border-[var(--ink)]/15 bg-white/80 p-6 text-[var(--ink)]"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="space-y-2">
                      <p className="font-mono text-xs font-bold tracking-wider text-[var(--maroon)] uppercase">
                        Official Participant Downloads &amp; Proshows
                      </p>
                      <h3 className="font-[family-name:var(--font-display)] text-xl font-extrabold text-[var(--ink)]">
                        Rulebooks, Music/Dance Acknowledgements &amp; Main Stage
                      </h3>
                      <p className="text-sm text-[var(--ink)]/80">
                        {buildFeeShortLine(flags.gstInclusive)} Every competition carries a branded
                        rulebook PDF; registered Music &amp; Dance participants unlock private
                        acknowledgements using Registration ID + DOB.
                      </p>
                    </div>
                  </div>

                  <div className="mt-5 flex flex-wrap gap-3">
                    <Link
                      href="/events"
                      className="inline-flex min-h-11 items-center gap-1.5 rounded-[var(--radius-pill)] bg-[var(--maroon)] px-5 py-2 text-xs font-extrabold text-[var(--cream)] hover:bg-[var(--maroon-bright)]"
                    >
                      <BookOpen className="h-4 w-4" aria-hidden="true" />
                      <span>All 22 Rulebooks</span>
                    </Link>
                    <Link
                      href="/acknowledgements/music"
                      className="inline-flex min-h-11 items-center gap-1.5 rounded-[var(--radius-pill)] border border-[var(--maroon)]/45 bg-white px-4 py-2 text-xs font-bold text-[var(--maroon)] hover:bg-[var(--maroon)]/10"
                    >
                      <FileCheck2 className="h-4 w-4" aria-hidden="true" />
                      <span>Music Ack</span>
                    </Link>
                    <Link
                      href="/acknowledgements/dance"
                      className="inline-flex min-h-11 items-center gap-1.5 rounded-[var(--radius-pill)] border border-[var(--maroon)]/45 bg-white px-4 py-2 text-xs font-bold text-[var(--maroon)] hover:bg-[var(--maroon)]/10"
                    >
                      <FileCheck2 className="h-4 w-4" aria-hidden="true" />
                      <span>Dance Ack</span>
                    </Link>
                    <Link
                      href="/proshows"
                      className="inline-flex min-h-11 items-center gap-1.5 rounded-[var(--radius-pill)] border border-[var(--ink)]/25 bg-[var(--cream)] px-4 py-2 text-xs font-bold text-[var(--ink)] hover:border-[var(--maroon)]"
                    >
                      <span>Proshows &amp; Valedictory</span>
                    </Link>
                  </div>
                </Card>

                {rulebookQrDataUrl && siteConfig.urls.rulebook ? (
                  <div className="flex justify-center">
                    <QRCard
                      value={siteConfig.urls.rulebook}
                      caption="SCAN FOR RULEBOOK"
                      ctaLabel="Download Rulebook"
                      initialDataUrl={rulebookQrDataUrl}
                      className="w-full max-w-xs"
                    />
                  </div>
                ) : null}

                {/* UN SDG Compact Row */}
                <div className="grid gap-4 sm:grid-cols-3">
                  {siteConfig.sdgs.map((sdg) => (
                    <Card
                      key={sdg.number}
                      accentVar={sdg.cssVar}
                      className="border-[var(--ink)]/15 bg-white/80 p-4 text-[var(--ink)]"
                    >
                      <div className="flex items-center gap-2.5">
                        <span
                          style={{ backgroundColor: sdg.cssVar }}
                          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-sm)] font-[family-name:var(--font-display)] text-lg font-extrabold text-white"
                        >
                          {sdg.number}
                        </span>
                        <div>
                          <p className="font-mono text-[10px] font-bold text-[var(--ink)]/65 uppercase">
                            SDG {sdg.number}
                          </p>
                          <h4 className="font-[family-name:var(--font-display)] text-sm font-extrabold">
                            {sdg.title}
                          </h4>
                        </div>
                      </div>
                      <p className="mt-2 text-xs leading-relaxed text-[var(--ink)]/75">
                        {sdg.statement}
                      </p>
                    </Card>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        <TornEdge fill="var(--cream)" flip />

        {/* ================================================================
            6. PARTICIPATING COLLEGES (DB-Backed)
            ================================================================ */}
        <ParticipatingCollegesSection
          colleges={participatingColleges}
          minColleges={minColleges}
        />

        {/* ================================================================
            7. CAMPUS & VENUE EXPLORATION (DB-Backed)
            ================================================================ */}
        <CampusVenuesPreviewSection venues={publicVenues} />

        {/* ================================================================
            8. LEADERBOARD PREVIEW (DB-Backed)
            ================================================================ */}
        <LeaderboardPreviewSection
          standings={leaderboardPayload.standings}
          lastPublishedAtIst={leaderboardPayload.lastPublishedAtIst}
        />

        {/* ================================================================
            9. MEET OUR TEAM (Student Coordinators + 9 Club Representatives)
            ================================================================ */}
        <HomeTeamPreviewSection representatives={clubRepresentatives} />

        {/* ================================================================
            10. ACCOMMODATION INFORMATION (Config/DB-Backed)
            ================================================================ */}
        <HomeAccommodationSection config={accommodationConfig} />

        {/* ================================================================
            11. SPONSORS & VERIFIED ACCREDITATIONS (Conditional)
            ================================================================ */}
        <ConditionalSponsorsSection verifiedAccreditations={verifiedAccreditations} />

        {/* ================================================================
            12. CONTACT & ESSENTIAL FAQS (Leads Directly Into SiteFooter)
            ================================================================ */}
        <section
          aria-labelledby="faq-contact-heading"
          className="relative z-10 border-t border-[var(--border-soft)] bg-[var(--night)] py-16 sm:py-20"
        >
          <div className="mx-auto grid max-w-6xl gap-10 px-4 sm:px-8 lg:grid-cols-12">
            <div className="min-w-0 lg:col-span-7">
              <div className="flex items-center gap-2 text-[var(--gold)]">
                <HelpCircle className="h-4 w-4" aria-hidden="true" />
                <span className="font-[family-name:var(--font-mono)] text-xs font-bold tracking-widest uppercase">
                  Essential Answers
                </span>
              </div>
              <h2 id="faq-contact-heading" className="text-display-md mt-2 text-[var(--ivory)]">
                Frequently Asked Questions
              </h2>
              <div className="mt-6">
                <Accordion
                  items={publicFaqs.slice(0, 4)}
                  allowMultiple
                  defaultOpenIds={[publicFaqs[0]?.id].filter((v): v is string => Boolean(v))}
                />
              </div>
              <div className="mt-4 flex flex-wrap gap-5">
                <Link
                  href="/faq"
                  className="inline-flex min-h-11 items-center gap-1.5 text-sm font-bold text-[var(--gold)] hover:underline"
                >
                  <span>View all FAQs</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  href="/hospitality"
                  className="inline-flex min-h-11 items-center gap-1.5 text-sm font-bold text-[var(--aqua)] hover:underline"
                >
                  <span>Hospitality &amp; Arrival Guide</span>
                </Link>
              </div>
            </div>

            <div className="min-w-0 space-y-5 lg:col-span-5">
              <Card accentVar="var(--gold)" className="bg-[var(--surface-card)] p-6">
                <p className="font-[family-name:var(--font-mono)] text-xs font-bold tracking-widest text-[var(--gold)] uppercase">
                  Official Helpline &amp; Contact Desk
                </p>
                <h3 className="mt-2 font-[family-name:var(--font-display)] text-xl font-extrabold text-[var(--ivory)]">
                  Reach the {siteConfig.name} Organisers
                </h3>
                <p className="mt-1.5 text-xs text-[var(--soft)]">
                  Questions on registration, approved colleges, rulebooks, or campus arrival? Reach us
                  directly or open the Help Desk assistant anytime.
                </p>

                <ul className="mt-5 space-y-3 text-sm">
                  <li className="flex items-center justify-between gap-2.5 rounded-[var(--radius-md)] border border-[var(--border-soft)] bg-[var(--night-deep)] px-3.5 py-2.5">
                    <span className="flex items-center gap-2.5">
                      <Phone className="h-4 w-4 shrink-0 text-[var(--gold)]" aria-hidden="true" />
                      <a
                        href={siteConfig.contact.enquiryPhone.tel}
                        className="font-semibold text-[var(--ivory)] hover:text-[var(--gold)] hover:underline"
                      >
                        {siteConfig.contact.enquiryPhone.display}
                      </a>
                    </span>
                    <CopyButton
                      value={siteConfig.contact.enquiryPhone.display}
                      label="helpline phone number"
                    />
                  </li>
                  <li className="flex items-center justify-between gap-2.5 rounded-[var(--radius-md)] border border-[var(--border-soft)] bg-[var(--night-deep)] px-3.5 py-2.5">
                    <span className="flex min-w-0 items-center gap-2.5">
                      <Mail className="h-4 w-4 shrink-0 text-[var(--aqua)]" aria-hidden="true" />
                      <EmailAddress className="truncate font-semibold text-[var(--ivory)] hover:text-[var(--gold)]" />
                    </span>
                    <CopyButton value={siteConfig.contact.email} label="official email" />
                  </li>
                  <li className="flex items-center justify-between gap-2.5 rounded-[var(--radius-md)] border border-[var(--border-soft)] bg-[var(--night-deep)] px-3.5 py-2.5">
                    <span className="flex items-center gap-2.5">
                      <InstagramIcon className="h-4 w-4 shrink-0 text-[var(--rose)]" />
                      <a
                        href={siteConfig.contact.instagram.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-semibold text-[var(--ivory)] hover:text-[var(--gold)] hover:underline"
                      >
                        {siteConfig.contact.instagram.handle}
                      </a>
                    </span>
                    <Link
                      href="/contact"
                      className="text-xs font-bold text-[var(--gold)] hover:underline"
                    >
                      Contact Page &rarr;
                    </Link>
                  </li>
                </ul>
              </Card>
            </div>
          </div>
        </section>
      </main>
    </>
  );
}
