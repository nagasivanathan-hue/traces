import type { Metadata } from "next";
import Link from "next/link";
import QRCode from "qrcode";
import { DESIGN_PALETTE } from "@/lib/contrast";
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Calendar,
  Compass,
  HelpCircle,
  Mail,
  MapPin,
  Phone,
  Sparkles,
  Trophy,
  Users,
} from "lucide-react";
import {
  BrushStroke,
  FolkBorder,
  InstagramIcon,
  PaintBlob,
  TornEdge,
  TracesWordmark,
} from "@/components/graphics";
import { FeeScheduleTable } from "@/components/faq/FeeScheduleTable";
import { AddFestivalCalendarButton } from "@/components/home/AddFestivalCalendarButton";
import { CinematicIntroGate } from "@/components/home/CinematicIntroGate";
import { HeroIntro } from "@/components/home/HeroIntro";
import { HighlightsCarousel } from "@/components/home/HighlightsCarousel";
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
  Ribbon,
  Ticket,
} from "@/components/ui";
import { buildFeeShortLine } from "@/config/pricing";
import {
  formatCategoryList,
  getVerifiedAccreditations,
  isRegistrationClosed,
  siteConfig,
} from "@/config/site";
import { getEnv } from "@/lib/env";
import { getFeatureFlags } from "@/lib/flags";
import { computeLiveScheduleWindows } from "@/lib/live-mode";
import {
  loadParticipatingColleges,
  loadPublicEvents,
  loadPublicFaqs,
  loadPublicSchedules,
  loadPublishedAnnouncements,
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
  { left: "31%", top: "82%", delay: "2.4s", color: "var(--maroon-bright)" },
  { left: "40%", top: "14%", delay: "0.4s", color: "var(--gold)" },
  { left: "48%", top: "74%", delay: "1.3s", color: "var(--amber)" },
  { left: "58%", top: "22%", delay: "2.1s", color: "var(--rose)" },
  { left: "66%", top: "64%", delay: "0.7s", color: "var(--cream)" },
  { left: "74%", top: "16%", delay: "1.6s", color: "var(--maroon-bright)" },
  { left: "82%", top: "48%", delay: "2.6s", color: "var(--gold)" },
  { left: "89%", top: "78%", delay: "1.1s", color: "var(--amber)" },
  { left: "92%", top: "24%", delay: "0.3s", color: "var(--amber)" },
  { left: "12%", top: "48%", delay: "1.9s", color: "var(--rose)" },
  { left: "28%", top: "60%", delay: "2.8s", color: "var(--gold)" },
  { left: "70%", top: "84%", delay: "0.5s", color: "var(--gold)" },
  { left: "86%", top: "62%", delay: "2.2s", color: "var(--amber)" },
];

export const dynamic = "force-dynamic";

export const metadata: Metadata = buildPageMetadata({
  title: `${siteConfig.name} 2027 — ${siteConfig.descriptor}`,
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

  const [publicEvents, publicSchedules, activeAnnouncements, participatingColleges, publicFaqs] =
    await Promise.all([
      loadPublicEvents(),
      flags.liveMode ? loadPublicSchedules() : Promise.resolve([]),
      loadPublishedAnnouncements(),
      loadParticipatingColleges(),
      loadPublicFaqs(flags.gstInclusive),
    ]);
  const liveWindow = flags.liveMode
    ? computeLiveScheduleWindows(publicSchedules, now)
    : null;

  const categoryCounts: Record<string, number> = {};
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
  const registerHref = flags.newRegistration ? "/register" : siteConfig.urls.registration;
  const registerQrTarget = flags.newRegistration
    ? `${siteConfig.urls.site}/register`
    : siteConfig.urls.registration;
  const [regQrDataUrl, rulebookQrDataUrl] = await Promise.all([
    QRCode.toDataURL(registerQrTarget, qrOpts),
    siteConfig.urls.rulebook
      ? QRCode.toDataURL(siteConfig.urls.rulebook, qrOpts)
      : Promise.resolve(null),
  ]);

  return (
    <>
      <JsonLd data={buildOrganizationJsonLd()} />
      <JsonLd data={buildFestivalEventJsonLd()} />

      <CinematicIntroGate enabled={flags.intro} />
      <PawTraceGate />

      <main className="relative overflow-hidden bg-[var(--bg)] text-[var(--text-body)]">
        {/* Decorative folk side borders on larger viewports */}
        <div className="pointer-events-none fixed inset-y-0 left-0 z-[var(--z-base)] hidden md:block">
          <FolkBorder side="left" />
        </div>
        <div className="pointer-events-none fixed inset-y-0 right-0 z-[var(--z-base)] hidden md:block">
          <FolkBorder side="right" />
        </div>

        {/* Live Event-Day Mode (auto during 23-24 Jan 2027 IST or ENABLE_LIVE_MODE=true) */}
        {liveWindow ? (
          <LiveFestModeStrip liveWindow={liveWindow} announcements={activeAnnouncements} />
        ) : null}

        {/* Live Published Announcements Banner */}
        {activeAnnouncements.length > 0 ? (
          <div
            role="region"
            aria-label="Festival announcements"
            className="relative z-20 border-b border-[var(--border-soft)] bg-[var(--bg-alt)] px-4 py-2 text-center text-xs font-semibold text-[var(--ivory)]"
          >
            <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-center gap-3">
              <span className="rounded-[var(--radius-pill)] bg-[var(--magenta)] px-2.5 py-0.5 text-[11px] font-extrabold text-[var(--night)] uppercase">
                Notice
              </span>
              <span>{activeAnnouncements[0]?.title}</span>
            </div>
          </div>
        ) : null}

        {/* ================================================================
            SECTION 1 — TRACES LION HERO (Temple Wash + 16 Embers + 6% Temple Stone)
            ================================================================ */}
        <section
          data-hero-trace-zone="true"
          className="relative z-10 flex min-h-[calc(100svh-5.5rem)] flex-col items-center justify-center overflow-hidden bg-[var(--night)] px-4 pt-10 pb-14 text-center text-[var(--ivory)] sm:px-10 sm:pt-14 sm:pb-20 md:px-16"
        >
          {/* Temple Radial Wash */}
          <div
            aria-hidden="true"
            style={{ backgroundImage: "var(--wash-hero)" }}
            className="pointer-events-none absolute inset-0"
          />

            {/* Faint Temple-Stone / Kolam Geometric Line Pattern at 6% */}
            <div
              aria-hidden="true"
              className="temple-pattern pointer-events-none absolute inset-0"
            />

            {/* Subtle 5% Warm Grain Dot Texture (zero SVG filter CPU cost) */}
            <div
              aria-hidden="true"
              style={{
                backgroundImage: "radial-gradient(rgba(var(--rgb-cream), 0.25) 0.75px, transparent 0.75px)",
                backgroundSize: "12px 12px",
              }}
              className="pointer-events-none absolute inset-0 opacity-[0.05]"
            />

            {/* 16 Sparse Atmospheric Ember Dots */}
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

            <div className="relative z-10 mx-auto flex max-w-5xl flex-col items-center">
            {/* Ivory Institutional Logo Shelf Pill */}
            <div className="ivory-surface flex flex-wrap items-center justify-center gap-2 rounded-[var(--radius-pill)] border border-[var(--ivory)]/40 bg-[var(--ivory)] px-4 py-1.5 text-xs font-bold text-[var(--ink)] shadow-[var(--shadow-1)]">
              <span>{siteConfig.college}</span>
              <span aria-hidden="true">·</span>
              <span className="rounded-[var(--radius-pill)] bg-[var(--gold)] px-2 py-0.5 font-mono text-[11px] font-extrabold text-[var(--night)]">
                Since {siteConfig.since}
              </span>
            </div>
            <p className="mt-2 font-[family-name:var(--font-script)] text-base text-[var(--soft)] sm:text-lg">
              {siteConfig.motto}
            </p>

            <p className="mt-4 text-xs font-extrabold tracking-[0.22em] text-[var(--blue-text)] uppercase sm:text-sm">
              {siteConfig.presentedBy} Presents
            </p>

            <div className="mt-4 flex w-full max-w-4xl flex-col items-center justify-center gap-5">
              <HeroIntro>
                <div className="w-full max-w-2xl px-2 drop-shadow-[0_10px_28px_rgba(255,45,155,0.22)]">
                  <TracesWordmark priority brandWordmark={flags.brandWordmark} />
                </div>
              </HeroIntro>
            </div>

            <BrushStroke className="mt-5 px-6 py-2 sm:px-8 sm:py-2.5">
              <p className="font-[family-name:var(--font-script)] text-lg leading-tight text-[var(--night)] sm:text-3xl">
                {siteConfig.tagline}
              </p>
            </BrushStroke>

            <h1 className="text-display-lg text-display-gradient mt-5 max-w-full">
              {siteConfig.descriptor}
            </h1>
            <p className="mt-2 max-w-full text-xs font-bold tracking-[0.22em] text-[var(--dim)] uppercase sm:text-sm">
              {siteConfig.subtitle} · {siteConfig.dates.displayShort}
            </p>

            <div className="mt-6 flex max-w-full flex-wrap items-center justify-center gap-3 sm:gap-4">
              <div className="inline-flex max-w-full items-center gap-2 rounded-[var(--radius-md)] border border-[var(--border-strong)]/45 bg-[var(--surface)] px-4 py-2.5 text-sm font-bold text-[var(--ivory)] shadow-[var(--shadow-1)]">
                <Calendar className="h-4 w-4 shrink-0 text-[var(--aqua)]" aria-hidden="true" />
                <span>{siteConfig.dates.display}</span>
              </div>
              <div className="inline-flex max-w-full items-center gap-2 rounded-[var(--radius-md)] border border-[var(--border-strong)]/45 bg-[var(--surface)] px-4 py-2.5 text-sm font-bold text-[var(--ivory)] shadow-[var(--shadow-1)]">
                <MapPin className="h-4 w-4 shrink-0 text-[var(--magenta-text)]" aria-hidden="true" />
                <span>{siteConfig.venueFull}</span>
              </div>
              <Ticket className="max-w-full">
                <span className="font-[family-name:var(--font-display)] text-base font-extrabold text-[var(--night)]">
                  {siteConfig.prizePool} PRIZE POOL
                </span>
              </Ticket>
            </div>

            <div className="mt-6">
              <Countdown
                targetIso={siteConfig.dates.startIso}
                endIso={siteConfig.dates.endIso}
                initialNowMs={now.getTime()}
              />
            </div>

            <div className="mt-6">
              <Ribbon>
                {closed ? (
                  <span className="font-extrabold text-[var(--cream)]">
                    Registrations Closed ({siteConfig.registrationDeadline.display})
                  </span>
                ) : (
                  <>
                    <span className="text-[var(--cream)]">Registration Deadline:</span>
                    <span className="font-extrabold text-[var(--gold)]">
                      {siteConfig.registrationDeadline.display} ({daysLeftToDeadline}{" "}
                      {daysLeftToDeadline === 1 ? "day" : "days"} left)
                    </span>
                  </>
                )}
              </Ribbon>
            </div>

            <div className="mt-7 flex flex-wrap items-center justify-center gap-3 sm:gap-4">
              {!closed ? (
                flags.newRegistration ? (
                  <Link
                    href={registerHref}
                    style={{ backgroundImage: "var(--gradient-hot)" }}
                    className="inline-flex min-h-12 items-center gap-2 rounded-[var(--radius-pill)] px-7 py-3 text-base font-extrabold text-[var(--night)] shadow-[var(--glow-magenta)] transition-transform hover:-translate-y-0.5"
                  >
                    <span>Register Now</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                ) : (
                  <a
                    href={registerHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ backgroundImage: "var(--gradient-hot)" }}
                    className="inline-flex min-h-12 items-center gap-2 rounded-[var(--radius-pill)] px-7 py-3 text-base font-extrabold text-[var(--night)] shadow-[var(--glow-magenta)] transition-transform hover:-translate-y-0.5"
                  >
                    <span>Register Now</span>
                    <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  </a>
                )
              ) : null}
              <Link
                href="/events"
                className="inline-flex min-h-12 items-center gap-2 rounded-[var(--radius-pill)] border-[1.5px] border-[var(--ivory)]/60 bg-transparent px-6 py-3 text-base font-semibold text-[var(--ivory)] transition-colors hover:border-[var(--gold)] hover:bg-[var(--raised)] hover:text-[var(--gold)]"
              >
                <span>Explore Events</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/schedule"
                className="inline-flex min-h-12 items-center gap-2 rounded-[var(--radius-pill)] border-[1.5px] border-[var(--ivory)]/40 bg-[var(--surface)] px-5 py-3 text-base font-semibold text-[var(--ivory)] transition-colors hover:border-[var(--aqua)] hover:text-[var(--aqua)]"
              >
                <span>View Schedule</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <AddFestivalCalendarButton
                size="lg"
                variant="ghost"
              />
            </div>

            {flags.designSystem ? (
              <div className="mt-5">
                <Link
                  href="/dev/design-system"
                  className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius-pill)] border border-[var(--border-strong)]/60 bg-[var(--surface)] px-4 py-2 text-xs font-semibold text-[var(--ivory)] hover:bg-[var(--raised)]"
                >
                  <Sparkles className="h-3.5 w-3.5 text-[var(--aqua)]" aria-hidden="true" />
                  <span>Open Living Style Guide</span>
                </Link>
              </div>
            ) : null}

            <a
              href="#about-fest"
              className="mt-7 inline-flex min-h-11 items-center gap-1.5 rounded-[var(--radius-pill)] px-4 py-2 text-xs font-bold tracking-widest text-[var(--aqua)] uppercase hover:text-[var(--gold)]"
            >
              <span>About Us</span>
              <ArrowDown className="h-4 w-4 motion-safe:animate-bounce" aria-hidden="true" />
            </a>
          </div>
        </section>

        <div className="festival-divider" />
        <TornEdge fill="var(--cream)" />

        {/* ================================================================
            SECTION 2 — ABOUT US (Editorial Cream Surface · SUPPORT)
            ================================================================ */}
        <section
          id="about-fest"
          aria-labelledby="about-us-heading"
          className="cream-surface relative z-10 bg-[var(--cream)] px-4 py-20 text-center text-[var(--ink)] sm:px-8 sm:py-24"
        >
          <div className="mx-auto max-w-4xl rounded-[var(--radius-xl)] border border-[var(--ink)]/15 bg-[var(--cream)] px-6 py-10 shadow-[var(--shadow-2)] sm:px-12 sm:py-14">
            <p className="font-[family-name:var(--font-mono)] text-xs font-bold tracking-[0.22em] text-[var(--maroon)] uppercase">
              {siteConfig.presentedBy} · {siteConfig.collegeShort} Madurai
            </p>
            <h2
              id="about-us-heading"
              className="text-display-lg mt-3 text-[var(--ink)]"
            >
              About Us
            </h2>
            <p className="prose-longform mx-auto mt-5 text-base leading-relaxed text-[var(--ink)]/85 sm:text-lg">
              Hosted at {siteConfig.college} (Since {siteConfig.since}), {siteConfig.name} is a{" "}
              {siteConfig.subtitle.toLowerCase()} uniting student talent across{" "}
              {formatCategoryList()}—celebrating creativity, ethics, and vibrant campus culture
              across {siteConfig.dates.display}.
            </p>

            <div className="mt-8 grid gap-3 sm:grid-cols-4">
              <div className="rounded-[var(--radius-md)] border border-[var(--ink)]/15 bg-[var(--cream)] p-4">
                <p className="font-[family-name:var(--font-display)] text-2xl font-extrabold text-[var(--maroon)]">
                  2 Days
                </p>
                <p className="mt-0.5 text-xs font-semibold text-[var(--ink)]/75">{siteConfig.dates.display}</p>
              </div>
              <div className="rounded-[var(--radius-md)] border border-[var(--ink)]/15 bg-[var(--cream)] p-4">
                <p className="font-[family-name:var(--font-display)] text-2xl font-extrabold text-[var(--maroon)]">
                  {siteConfig.categories.length}
                </p>
                <p className="mt-0.5 text-xs font-semibold text-[var(--ink)]/75">Cultural Clusters</p>
              </div>
              <div className="rounded-[var(--radius-md)] border border-[var(--ink)]/15 bg-[var(--cream)] p-4">
                <p className="font-[family-name:var(--font-display)] text-2xl font-extrabold text-[var(--maroon)]">
                  {publicEvents.length}
                </p>
                <p className="mt-0.5 text-xs font-semibold text-[var(--ink)]/75">Competitions</p>
              </div>
              <div className="rounded-[var(--radius-md)] border border-[var(--ink)]/15 bg-[var(--cream)] p-4">
                <p className="font-[family-name:var(--font-display)] text-2xl font-extrabold text-[var(--ink)]">
                  {siteConfig.prizePool}
                </p>
                <p className="mt-0.5 text-xs font-semibold text-[var(--ink)]/75">Total Prize Pool</p>
              </div>
            </div>

            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link
                href="/team"
                className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius-pill)] bg-[var(--maroon)] px-5 py-2 text-sm font-extrabold text-[var(--cream)] shadow-[var(--shadow-1)] transition-colors hover:bg-[var(--maroon-bright)]"
              >
                <Users className="h-4 w-4" aria-hidden="true" />
                <span>Meet Our Team</span>
              </Link>
              <Link
                href="/hospitality"
                className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius-pill)] border-[1.5px] border-[var(--maroon)]/55 bg-transparent px-5 py-2 text-sm font-bold text-[var(--ink)] transition-colors hover:border-[var(--maroon)] hover:bg-[var(--maroon)]/10"
              >
                <span>Hospitality &amp; Check-in</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>

        <TornEdge fill="var(--cream)" flip />
        <div className="festival-divider" />

        {/* ================================================================
            SECTION 3 — HIGHLIGHTS CAROUSEL (--night)
            ================================================================ */}
        <section
          id="highlights"
          aria-labelledby="highlights-heading"
          className="relative z-10 bg-[var(--night)] px-4 py-20 text-center text-[var(--ivory)] sm:px-8 sm:py-24"
        >
          <div className="mx-auto max-w-5xl space-y-10">
            <div>
              <p className="font-[family-name:var(--font-mono)] text-xs font-bold tracking-[0.22em] text-[var(--magenta-text)] uppercase">
                Festival Spotlight
              </p>
              <h2 id="highlights-heading" className="text-display-lg text-display-gradient mt-2">
                Highlights
              </h2>
            </div>

            <HighlightsCarousel
              enableRegistration={flags.newRegistration}
              categoryCounts={categoryCounts}
            />
          </div>
        </section>

        <div className="festival-divider" />
        <TornEdge fill="var(--surface)" />

        {/* ================================================================
            SECTION 4 — 5 CLUSTERS & FEATURED COMPETITIONS (--surface)
            ================================================================ */}
        <section
          aria-labelledby="categories-heading"
          className="relative z-10 bg-[var(--surface)] py-16 sm:py-20"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-8 md:px-14">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="font-[family-name:var(--font-mono)] text-xs font-bold tracking-[0.2em] text-[var(--magenta-text)] uppercase">
                  Event Clusters
                </p>
                <h2 id="categories-heading" className="text-display-md text-display-gradient mt-2">
                  Explore all {publicEvents.length} competitions
                </h2>
              </div>
              <Link
                href="/events"
                className="inline-flex min-h-11 items-center gap-1.5 text-sm font-bold text-[var(--aqua)] hover:text-[var(--gold)] hover:underline"
              >
                <span>Open Events Directory</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>

            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
              {siteConfig.categories.map((category) => {
                const count = categoryCounts[category.slug] ?? 0;
                return (
                  <Link
                    key={category.id}
                    href={`/events/${category.slug}`}
                    className="group block min-w-0 rounded-[var(--radius-lg)] focus-visible:outline-offset-4"
                  >
                    <Card
                      interactive
                      accentVar={category.cssVar}
                      className="flex h-full flex-col items-center p-4 text-center sm:p-6"
                    >
                      <PaintBlob
                        colorToken={category.colorToken}
                        iconName={category.iconName}
                        size="md"
                      />
                      <Badge tone="paper" className="mt-3">
                        {count} {count === 1 ? "event" : "events"}
                      </Badge>
                      <h3 className="mt-3 max-w-full break-words font-[family-name:var(--font-display)] text-lg font-extrabold text-[var(--ivory)]">
                        {category.name}
                      </h3>
                      <p className="mt-2 flex-1 text-sm text-[var(--soft)]">
                        {category.tagline}
                      </p>
                      <span className="mt-4 inline-flex items-center gap-1 text-xs font-bold tracking-wider text-[var(--aqua)] uppercase group-hover:text-[var(--gold)] group-hover:underline">
                        <span>Explore Cluster</span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                    </Card>
                  </Link>
                );
              })}
            </div>

            {publicEvents.length > 0 ? (
              <div className="mt-12 border-t border-[var(--border-soft)] pt-8">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-[family-name:var(--font-display)] text-lg font-extrabold text-[var(--ivory)]">
                    Featured Competitions
                  </h3>
                  <Link
                    href="/schedule"
                    className="inline-flex min-h-10 items-center gap-1 text-xs font-bold tracking-wider text-[var(--aqua)] uppercase hover:text-[var(--gold)] hover:underline"
                  >
                    <span>See Full Day 1 &amp; Day 2 Schedule</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
                <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {publicEvents.slice(0, 4).map((ev) => (
                    <Link
                      key={ev.slug}
                      href={`/events/${ev.slug}`}
                      className="group block rounded-[var(--radius-lg)]"
                    >
                      <Card interactive className="flex h-full flex-col p-4">
                        <div className="flex items-center justify-between gap-2">
                          <Badge tone="paper">Day {ev.day}</Badge>
                          <span className="font-mono text-[11px] font-bold text-[var(--dim)] uppercase">
                            {ev.mode}
                          </span>
                        </div>
                        <h4 className="mt-2 font-[family-name:var(--font-display)] text-base font-extrabold text-[var(--ivory)] group-hover:text-[var(--gold)]">
                          {ev.title}
                        </h4>
                        <p className="mt-1 line-clamp-2 flex-1 text-xs text-[var(--soft)]">
                          {ev.tagline}
                        </p>
                        <p className="mt-3 text-[11px] font-semibold text-[var(--dim)]">
                          {ev.timeDisplay ?? "Timing TBA"} · {ev.venue ?? "TCE Campus"}
                        </p>
                      </Card>
                    </Link>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        </section>

        <TornEdge fill="var(--surface)" flip />
        <div className="festival-divider" />

        {/* Dual QR Codes & Rulebook Section (--night) */}
        <section
          aria-labelledby="qr-heading"
          className="relative z-10 bg-[var(--night)] py-16 sm:py-20"
        >
          <div className="mx-auto max-w-5xl px-4 sm:px-8 md:px-14">
            <div className="text-center">
              <p className="font-[family-name:var(--font-mono)] text-xs font-bold tracking-[0.2em] text-[var(--aqua)] uppercase">
                Quick Access
              </p>
              <h2 id="qr-heading" className="text-display-md text-display-gradient mt-2">
                Register &amp; read the official rulebook
              </h2>
              <p className="mx-auto mt-2 max-w-2xl text-sm text-[var(--soft)] sm:text-base">
                {buildFeeShortLine(flags.gstInclusive)} Register or scan before{" "}
                {siteConfig.registrationDeadline.display}.
              </p>
            </div>

            <div className="mt-10 grid justify-items-center gap-6 sm:grid-cols-2">
              <QRCard
                value={registerQrTarget}
                caption="SCAN TO REGISTER"
                ctaLabel={closed ? "Registration Portal" : "Open Registration"}
                initialDataUrl={regQrDataUrl}
                className="w-full max-w-xs"
              />
              {siteConfig.urls.rulebook ? (
                <QRCard
                  value={siteConfig.urls.rulebook}
                  caption="SCAN FOR RULEBOOK"
                  ctaLabel="Download Rulebook"
                  initialDataUrl={rulebookQrDataUrl}
                  className="w-full max-w-xs"
                />
              ) : (
                <Card
                  accentVar="var(--amber)"
                  className="flex w-full max-w-xs flex-col items-center justify-center gap-3 p-5 text-center"
                >
                  <p className="font-[family-name:var(--font-display)] text-sm font-extrabold tracking-wider text-[var(--gold)] uppercase">
                    Per-Event Rulebooks (PDF)
                  </p>
                  <p className="text-xs leading-relaxed text-[var(--soft)]">
                    Individual rulebooks and judging criteria are available on each competition page.
                  </p>
                  <Link
                    href="/events"
                    className="mt-1 inline-flex min-h-11 items-center gap-1.5 rounded-[var(--radius-pill)] border border-[var(--amber)] px-4 py-2 text-xs font-bold text-[var(--gold)] hover:bg-[var(--raised)]"
                  >
                    <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Browse Event Rulebooks</span>
                  </Link>
                </Card>
              )}
            </div>
          </div>
        </section>

        {/* Participating Colleges Section (DB-backed on --surface) */}
        <section
          aria-labelledby="colleges-heading"
          className="relative z-10 border-t border-[var(--border-soft)] bg-[var(--surface)] py-12 sm:py-14"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-8 md:px-14">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="font-[family-name:var(--font-mono)] text-xs font-bold tracking-[0.2em] text-[var(--aqua)] uppercase">
                  Intercollegiate Contingents
                </p>
                <h2 id="colleges-heading" className="text-display-md mt-1 text-[var(--ivory)]">
                  Participating Colleges
                </h2>
              </div>
              <Link
                href="/events"
                className="inline-flex min-h-10 items-center gap-1.5 text-sm font-bold text-[var(--aqua)] hover:text-[var(--gold)] hover:underline"
              >
                <span>Open Event Directory</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>

            {participatingColleges.length >= minColleges ? (
              <ul className="mt-6 flex flex-wrap gap-2.5">
                {participatingColleges.map((col) => (
                  <li key={col.id}>
                    <Badge tone="paper" className="px-3.5 py-1.5">
                      {col.name}
                      {col.city ? ` · ${col.city}` : ""}
                    </Badge>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-4 text-sm text-[var(--soft)]">
                Colleges appear here as registrations open.
              </p>
            )}
          </div>
        </section>

        {/* SDG Commitment Section (--surface) */}
        <section
          aria-labelledby="sdg-heading"
          className="relative z-10 border-y border-[var(--border-soft)] bg-[var(--surface)] py-16 sm:py-20"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-8 md:px-14">
            <div className="max-w-2xl">
              <p className="font-[family-name:var(--font-mono)] text-xs font-bold tracking-[0.2em] text-[var(--magenta-text)] uppercase">
                Purpose &amp; Impact
              </p>
              <h2 id="sdg-heading" className="text-display-md text-display-gradient mt-2">
                Aligned with the UN Sustainable Development Goals
              </h2>
              <p className="mt-2 text-sm text-[var(--soft)] sm:text-base">
                {siteConfig.name} pairs campus arts with inclusive participation, student
                leadership, and creative learning.
              </p>
            </div>

            <div className="mt-8 grid gap-5 md:grid-cols-3">
              {siteConfig.sdgs.map((sdg) => (
                <Card key={sdg.number} accentVar={sdg.cssVar} className="flex flex-col p-6">
                  <div className="flex items-center gap-3">
                    <span
                      style={{ backgroundColor: sdg.cssVar }}
                      className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-[var(--radius-md)] font-[family-name:var(--font-display)] text-2xl font-extrabold text-white"
                    >
                      {sdg.number}
                    </span>
                    <div className="min-w-0">
                      <p className="font-[family-name:var(--font-mono)] text-xs font-bold text-[var(--dim)] uppercase">
                        SDG {sdg.number}
                      </p>
                      <h3 className="break-words font-[family-name:var(--font-display)] text-lg font-extrabold text-[var(--ivory)]">
                        {sdg.title}
                      </h3>
                    </div>
                  </div>
                  <p className="mt-4 text-sm leading-relaxed text-[var(--soft)]">
                    {sdg.statement}
                  </p>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* Official Ivory Logo Shelf for Verified Institutional Accreditations */}
        {verifiedAccreditations.length > 0 ? (
          <section
            aria-labelledby="accreditations-heading"
            className="ivory-surface relative z-10 border-b border-[var(--ink)]/12 bg-[var(--ivory)] py-10 text-[var(--ink)]"
          >
            <div className="mx-auto max-w-6xl px-4 sm:px-8 md:px-14">
              <h2
                id="accreditations-heading"
                className="text-center font-[family-name:var(--font-display)] text-sm font-extrabold tracking-widest text-[var(--ink)]/80 uppercase"
              >
                {siteConfig.college} — Institutional Accreditations
              </h2>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-4">
                {verifiedAccreditations.map((acc) => (
                  <div
                    key={acc.id}
                    className="flex items-center gap-3 rounded-[var(--radius-md)] border border-[var(--ink)]/12 bg-white px-4 py-2.5 shadow-xs"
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
          </section>
        ) : null}

        {/* FAQ, Explore & Leaderboard Preview (Editorial Cream Surface · SUPPORT) */}
        <TornEdge fill="var(--cream)" />
        <section
          aria-labelledby="faq-preview-heading"
          className="cream-surface relative z-10 bg-[var(--cream)] py-16 text-[var(--ink)] sm:py-20"
        >
          <div className="mx-auto grid max-w-6xl gap-10 px-4 sm:px-8 md:px-14 lg:grid-cols-12">
            <div className="min-w-0 lg:col-span-7">
              <div className="flex items-center gap-2 text-[var(--maroon)]">
                <HelpCircle className="h-4 w-4" aria-hidden="true" />
                <span className="font-[family-name:var(--font-mono)] text-xs font-bold tracking-widest uppercase">
                  Essential Answers
                </span>
              </div>
              <h2 id="faq-preview-heading" className="text-display-md mt-2 text-[var(--ink)]">
                Frequently asked questions
              </h2>
              <div className="mt-6">
                <Accordion
                  items={publicFaqs.slice(0, 4).map((item) =>
                    item.id === "fee"
                      ? {
                          ...item,
                          answer: (
                            <div className="space-y-3">
                              <p>{item.answer}</p>
                              <FeeScheduleTable />
                            </div>
                          ),
                        }
                      : item
                  )}
                  allowMultiple
                  defaultOpenIds={publicFaqs.slice(0, 4).map((item) => item.id)}
                />
              </div>
              <div className="mt-4 flex flex-wrap gap-5">
                <Link
                  href="/faq"
                  className="inline-flex min-h-11 items-center gap-1.5 text-sm font-bold text-[var(--maroon)] hover:underline"
                >
                  <span>View all FAQs</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  href="/hospitality"
                  className="inline-flex min-h-11 items-center gap-1.5 text-sm font-bold text-[var(--ink)] hover:text-[var(--maroon)] hover:underline"
                >
                  <span>Hospitality &amp; Arrival Guide</span>
                </Link>
              </div>
            </div>

            <div className="min-w-0 space-y-5 lg:col-span-5">
              <Card accentVar="var(--maroon)" className="border-[var(--ink)]/15 bg-[var(--cream)] p-6">
                <p className="font-[family-name:var(--font-mono)] text-xs font-bold tracking-widest text-[var(--maroon)] uppercase">
                  Explore &amp; Compete
                </p>
                <h3 className="mt-2 font-[family-name:var(--font-display)] text-2xl font-extrabold text-[var(--ink)]">
                  Campus Map &amp; Leaderboard
                </h3>
                <p className="mt-2 text-sm text-[var(--ink)]/80">
                  Locate seminar halls, open stages, and registration check-in on {siteConfig.venueFull},
                  or view approved college standings.
                </p>
                <div className="mt-5 flex flex-wrap gap-3">
                  <Link
                    href="/explore"
                    className="inline-flex min-h-11 items-center gap-1.5 rounded-[var(--radius-pill)] bg-[var(--maroon)] px-5 py-2 text-sm font-extrabold text-[var(--cream)] shadow-[var(--shadow-1)] transition-colors hover:bg-[var(--maroon-bright)]"
                  >
                    <Compass className="h-4 w-4" aria-hidden="true" />
                    <span>Explore Campus</span>
                  </Link>
                  <Link
                    href="/leaderboard"
                    className="inline-flex min-h-11 items-center gap-1.5 rounded-[var(--radius-pill)] border border-[var(--ink)]/35 px-4 py-2 text-sm font-semibold text-[var(--ink)] hover:border-[var(--maroon)] hover:bg-[var(--maroon)]/10"
                  >
                    <Trophy className="h-4 w-4" aria-hidden="true" />
                    <span>Leaderboard</span>
                  </Link>
                  <Link
                    href="/schedule"
                    className="inline-flex min-h-11 items-center gap-1.5 rounded-[var(--radius-pill)] border border-[var(--ink)]/35 px-4 py-2 text-sm font-semibold text-[var(--ink)] hover:border-[var(--maroon)] hover:bg-[var(--maroon)]/10"
                  >
                    <BookOpen className="h-4 w-4" aria-hidden="true" />
                    <span>Schedule</span>
                  </Link>
                </div>
              </Card>

              <Card accentVar="var(--maroon)" className="border-[var(--ink)]/15 bg-[var(--cream)] p-6">
                <p className="font-[family-name:var(--font-mono)] text-xs font-bold tracking-widest text-[var(--maroon)] uppercase">
                  Official Helpline
                </p>
                <h3 className="mt-2 font-[family-name:var(--font-display)] text-xl font-extrabold text-[var(--ink)]">
                  Reach the {siteConfig.name} desk
                </h3>
                <ul className="mt-4 space-y-2.5 text-sm">
                  <li className="flex items-center justify-between gap-2.5">
                    <span className="flex items-center gap-2.5">
                      <Phone className="h-4 w-4 shrink-0 text-[var(--maroon)]" aria-hidden="true" />
                      <a
                        href={siteConfig.contact.enquiryPhone.tel}
                        className="font-semibold text-[var(--maroon)] hover:underline"
                      >
                        {siteConfig.contact.enquiryPhone.display}
                      </a>
                    </span>
                    <CopyButton
                      value={siteConfig.contact.enquiryPhone.display}
                      label="helpline phone number"
                    />
                  </li>
                  <li className="flex items-center justify-between gap-2.5">
                    <span className="flex items-center gap-2.5">
                      <Mail
                        className="h-4 w-4 shrink-0 text-[var(--maroon)]"
                        aria-hidden="true"
                      />
                      <EmailAddress className="font-semibold text-[var(--ink)] hover:text-[var(--maroon)]" />
                    </span>
                    <CopyButton value={siteConfig.contact.email} label="official email" />
                  </li>
                  <li className="flex items-center gap-2.5">
                    <InstagramIcon className="h-4 w-4 shrink-0 text-[var(--maroon)]" />
                    <a
                      href={siteConfig.contact.instagram.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-semibold text-[var(--maroon)] hover:underline"
                    >
                      {siteConfig.contact.instagram.handle}
                    </a>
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
