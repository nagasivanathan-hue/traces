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
import { AddFestivalCalendarButton } from "@/components/home/AddFestivalCalendarButton";
import { HeroIntro } from "@/components/home/HeroIntro";
import { HighlightsCarousel } from "@/components/home/HighlightsCarousel";
import { JsonLd } from "@/components/seo/JsonLd";
import {
  Accordion,
  Badge,
  Card,
  Countdown,
  EmailAddress,
  QRCard,
  Ribbon,
  Ticket,
} from "@/components/ui";
import { getVerifiedAccreditations, isRegistrationClosed, siteConfig } from "@/config/site";
import { announcementsData } from "@/data/announcements";
import { eventsData, getEventsCountByCategory } from "@/data/events";
import { faqData } from "@/data/faq";
import { getFeatureFlags } from "@/lib/flags";
import {
  buildFestivalEventJsonLd,
  buildOrganizationJsonLd,
  buildPageMetadata,
} from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: `${siteConfig.name} 2027 — ${siteConfig.descriptor}`,
  description: `${siteConfig.presentedBy} presents ${siteConfig.name} — ${siteConfig.subtitle} at ${siteConfig.venue} on ${siteConfig.dates.display}. ${siteConfig.tagline}.`,
  path: "/",
  useDefaultTitle: true,
});

export default async function HomePage() {
  const flags = getFeatureFlags();
  const closed = isRegistrationClosed();
  const verifiedAccreditations = getVerifiedAccreditations();
  const categoryCounts = getEventsCountByCategory();
  const activeAnnouncements = announcementsData;

  const qrOpts = {
    errorCorrectionLevel: "Q" as const,
    margin: 1,
    width: 180,
    color: { dark: DESIGN_PALETTE.ink, light: "#FFFFFF" },
  };
  const [regQrDataUrl, rulebookQrDataUrl] = await Promise.all([
    QRCode.toDataURL(siteConfig.urls.registration, qrOpts),
    QRCode.toDataURL(siteConfig.urls.rulebook, qrOpts),
  ]);

  const registerHref = flags.registration ? "/register" : siteConfig.urls.registration;

  return (
    <>
      <JsonLd data={buildOrganizationJsonLd()} />
      <JsonLd data={buildFestivalEventJsonLd()} />

      <main className="relative overflow-hidden bg-[var(--ivory)]">
        {/* Decorative folk side borders on larger viewports */}
        <div className="pointer-events-none fixed inset-y-0 left-0 z-[var(--z-base)] hidden md:block">
          <FolkBorder side="left" />
        </div>
        <div className="pointer-events-none fixed inset-y-0 right-0 z-[var(--z-base)] hidden md:block">
          <FolkBorder side="right" />
        </div>

        {/* Live Published Announcements Banner */}
        {activeAnnouncements.length > 0 ? (
          <div
            role="region"
            aria-label="Festival announcements"
            className="relative z-20 border-b border-[var(--ivory)]/15 bg-[var(--charcoal)] px-4 py-2 text-center text-xs font-semibold text-[var(--ivory)]"
          >
            <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-center gap-3">
              <span className="rounded-[var(--radius-pill)] bg-[var(--coral)] px-2 py-0.5 text-[11px] font-bold text-[var(--ink)] uppercase">
                Notice
              </span>
              <span>{activeAnnouncements[0]?.title}</span>
            </div>
          </div>
        ) : null}

        {/* ================================================================
            SECTION 1 — CINEMATIC HERO
            ================================================================ */}
        <section className="relative z-10 flex min-h-[calc(100svh-5.5rem)] flex-col items-center justify-center overflow-hidden bg-[var(--plum)] px-4 pt-10 pb-14 text-center text-[var(--ivory)] sm:px-10 sm:pt-14 sm:pb-20 md:px-16">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-35"
            style={{
              backgroundImage:
                "radial-gradient(circle at 18% 22%, rgba(255, 90, 95, 0.34), transparent 46%), radial-gradient(circle at 82% 28%, rgba(245, 211, 0, 0.25), transparent 44%), radial-gradient(circle at 50% 85%, rgba(213, 204, 226, 0.16), transparent 50%)",
            }}
          />

          <div className="relative z-10 mx-auto flex max-w-5xl flex-col items-center">
            <div className="flex flex-wrap items-center justify-center gap-2">
              <Badge tone="ink" className="border border-[var(--ivory)]/20 bg-[var(--plum-surface)] text-[var(--ivory)]">
                {siteConfig.college}
              </Badge>
              <Badge tone="gold">Since {siteConfig.since}</Badge>
            </div>
            <p className="mt-2 font-[family-name:var(--font-script)] text-base text-[var(--plum-muted)] sm:text-lg">
              {siteConfig.motto}
            </p>

            <p className="mt-4 text-xs font-extrabold tracking-[0.22em] text-[var(--gold)] uppercase sm:text-sm">
              {siteConfig.presentedBy} Presents
            </p>

            <div className="mt-4 w-full max-w-3xl">
              <HeroIntro>
                <TracesWordmark priority className="drop-shadow-[0_10px_28px_rgba(0,0,0,0.45)]" />
              </HeroIntro>
            </div>

            <BrushStroke className="mt-5 px-6 py-2 sm:px-8 sm:py-2.5">
              <p className="font-[family-name:var(--font-script)] text-lg leading-tight text-[var(--ink)] sm:text-3xl">
                {siteConfig.tagline}
              </p>
            </BrushStroke>
            <p className="mt-2 text-xs font-bold tracking-[0.24em] text-[var(--plum-muted)] uppercase sm:text-sm">
              {siteConfig.secondaryTagline}
            </p>

            <h1 className="text-display-lg mt-5 max-w-full text-[var(--ivory)]">
              {siteConfig.descriptor}
            </h1>
            <p className="mt-2 max-w-full text-xs font-bold tracking-[0.22em] text-[var(--plum-muted)] uppercase sm:text-sm">
              {siteConfig.subtitle} · {siteConfig.dates.displayShort}
            </p>

            <div className="mt-6 flex max-w-full flex-wrap items-center justify-center gap-3 sm:gap-4">
              <div className="inline-flex max-w-full items-center gap-2 rounded-[var(--radius-md)] border border-[var(--ivory)]/20 bg-[var(--plum-surface)] px-4 py-2.5 text-sm font-bold text-[var(--ivory)]">
                <Calendar className="h-4 w-4 shrink-0 text-[var(--gold)]" aria-hidden="true" />
                <span>{siteConfig.dates.display}</span>
              </div>
              <div className="inline-flex max-w-full items-center gap-2 rounded-[var(--radius-md)] border border-[var(--ivory)]/20 bg-[var(--plum-surface)] px-4 py-2.5 text-sm font-bold text-[var(--ivory)]">
                <MapPin className="h-4 w-4 shrink-0 text-[var(--coral)]" aria-hidden="true" />
                <span>{siteConfig.venueFull}</span>
              </div>
              <Ticket className="max-w-full">
                <span className="font-[family-name:var(--font-display)] text-base font-extrabold">
                  {siteConfig.prizePool} PRIZE POOL
                </span>
              </Ticket>
            </div>

            <div className="mt-6">
              <Countdown targetIso={siteConfig.dates.startIso} endIso={siteConfig.dates.endIso} />
            </div>

            <div className="mt-6">
              <Ribbon>
                {closed ? (
                  <span className="text-[var(--crimson-deep)]">
                    Registrations Closed ({siteConfig.registrationDeadline.display})
                  </span>
                ) : (
                  <>
                    <span>Registration Deadline:</span>
                    <span className="text-[var(--crimson-deep)]">
                      {siteConfig.registrationDeadline.display}
                    </span>
                  </>
                )}
              </Ribbon>
            </div>

            <div className="mt-7 flex flex-wrap items-center justify-center gap-3 sm:gap-4">
              {!closed ? (
                flags.registration ? (
                  <Link
                    href={registerHref}
                    className="inline-flex min-h-12 items-center gap-2 rounded-[var(--radius-pill)] bg-[var(--gold)] px-7 py-3 text-base font-extrabold text-[var(--ink)] shadow-[var(--shadow-2)] transition-transform hover:-translate-y-0.5"
                  >
                    <span>Register Now</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                ) : (
                  <a
                    href={registerHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-12 items-center gap-2 rounded-[var(--radius-pill)] bg-[var(--gold)] px-7 py-3 text-base font-extrabold text-[var(--ink)] shadow-[var(--shadow-2)] transition-transform hover:-translate-y-0.5"
                  >
                    <span>Register Now</span>
                    <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  </a>
                )
              ) : null}
              <Link
                href="/events"
                className="inline-flex min-h-12 items-center gap-2 rounded-[var(--radius-pill)] border-2 border-[var(--ivory)] bg-[var(--plum-surface)] px-6 py-3 text-base font-semibold text-[var(--ivory)] transition-colors hover:bg-[var(--ivory)] hover:text-[var(--plum)]"
              >
                <span>Explore Events</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <AddFestivalCalendarButton
                size="lg"
                variant="ghost"
                className="border-[var(--ivory)]/30 bg-[var(--plum-surface)] text-[var(--ivory)] hover:bg-[var(--ivory)] hover:text-[var(--plum)]"
              />
            </div>

            {flags.designSystem ? (
              <div className="mt-5">
                <Link
                  href="/dev/design-system"
                  className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius-pill)] border border-[var(--ivory)]/25 bg-[var(--plum-surface)] px-4 py-2 text-xs font-semibold text-[var(--ivory)] hover:bg-[var(--ivory)] hover:text-[var(--plum)]"
                >
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Open Living Style Guide</span>
                </Link>
              </div>
            ) : null}

            <a
              href="#about-fest"
              className="mt-7 inline-flex min-h-11 items-center gap-1.5 rounded-[var(--radius-pill)] px-4 py-2 text-xs font-bold tracking-widest text-[var(--plum-muted)] uppercase hover:text-[var(--ivory)]"
            >
              <span>About Us</span>
              <ArrowDown className="h-4 w-4 motion-safe:animate-bounce" aria-hidden="true" />
            </a>
          </div>
        </section>

        {/* ================================================================
            SECTION 2 — ABOUT US (Centered Tablet Showcase)
            ================================================================ */}
        <section
          id="about-fest"
          aria-labelledby="about-us-heading"
          className="relative z-10 border-t border-[var(--ivory)]/10 bg-[var(--charcoal)] px-4 py-20 text-center text-[var(--ivory)] sm:px-8 sm:py-24"
        >
          <div className="mx-auto max-w-4xl rounded-[var(--radius-xl)] border-2 border-[var(--gold)]/45 bg-[var(--plum)] px-6 py-10 shadow-[var(--shadow-3)] sm:px-12 sm:py-14">
            <p className="font-[family-name:var(--font-mono)] text-xs font-bold tracking-[0.22em] text-[var(--gold)] uppercase">
              {siteConfig.presentedBy} · {siteConfig.collegeShort} Madurai
            </p>
            <h2
              id="about-us-heading"
              className="text-display-lg mt-3 text-[var(--ivory)]"
            >
              About Us
            </h2>
            <p className="mx-auto mt-5 max-w-2xl text-sm leading-relaxed text-[var(--plum-muted)] sm:text-base">
              Hosted at {siteConfig.college} (Since {siteConfig.since}), {siteConfig.name} is a{" "}
              {siteConfig.subtitle.toLowerCase()} uniting intercollegiate talent across music,
              dance, theatre, fine arts, literary competitions, and strategy events—celebrating
              student creativity, ethics, and vibrant campus culture across two unforgettable days.
            </p>

            <div className="mt-8 grid gap-3 sm:grid-cols-4">
              <div className="rounded-[var(--radius-md)] border border-[var(--ivory)]/15 bg-[var(--plum-surface)] p-4">
                <p className="font-[family-name:var(--font-display)] text-2xl font-extrabold text-[var(--gold)]">
                  2 Days
                </p>
                <p className="mt-0.5 text-xs text-[var(--plum-muted)]">{siteConfig.dates.display}</p>
              </div>
              <div className="rounded-[var(--radius-md)] border border-[var(--ivory)]/15 bg-[var(--plum-surface)] p-4">
                <p className="font-[family-name:var(--font-display)] text-2xl font-extrabold text-[var(--gold)]">
                  {siteConfig.categories.length}
                </p>
                <p className="mt-0.5 text-xs text-[var(--plum-muted)]">Cultural Clusters</p>
              </div>
              <div className="rounded-[var(--radius-md)] border border-[var(--ivory)]/15 bg-[var(--plum-surface)] p-4">
                <p className="font-[family-name:var(--font-display)] text-2xl font-extrabold text-[var(--gold)]">
                  {eventsData.length}
                </p>
                <p className="mt-0.5 text-xs text-[var(--plum-muted)]">Competitions</p>
              </div>
              <div className="rounded-[var(--radius-md)] border border-[var(--ivory)]/15 bg-[var(--plum-surface)] p-4">
                <p className="font-[family-name:var(--font-display)] text-2xl font-extrabold text-[var(--gold)]">
                  {siteConfig.prizePool}
                </p>
                <p className="mt-0.5 text-xs text-[var(--plum-muted)]">Total Prize Pool</p>
              </div>
            </div>

            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link
                href="/team"
                className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius-pill)] bg-[var(--ivory)] px-5 py-2 text-sm font-bold text-[var(--plum)] hover:opacity-95"
              >
                <Users className="h-4 w-4" aria-hidden="true" />
                <span>Meet Our Team</span>
              </Link>
              <Link
                href="/hospitality"
                className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius-pill)] border border-[var(--ivory)]/35 bg-[var(--plum-surface)] px-5 py-2 text-sm font-bold text-[var(--ivory)] hover:bg-[var(--ivory)] hover:text-[var(--plum)]"
              >
                <span>Hospitality &amp; Check-in</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>

        {/* ================================================================
            SECTION 3 — HIGHLIGHTS CAROUSEL
            ================================================================ */}
        <section
          id="highlights"
          aria-labelledby="highlights-heading"
          className="relative z-10 border-t border-[var(--ivory)]/10 bg-[var(--plum)] px-4 py-20 text-center text-[var(--ivory)] sm:px-8 sm:py-24"
        >
          <div className="mx-auto max-w-5xl space-y-10">
            <div>
              <p className="font-[family-name:var(--font-mono)] text-xs font-bold tracking-[0.22em] text-[var(--gold)] uppercase">
                Festival Spotlight
              </p>
              <h2 id="highlights-heading" className="text-display-lg mt-2 text-[var(--ivory)]">
                Highlights
              </h2>
            </div>

            <HighlightsCarousel />
          </div>
        </section>

        <TornEdge fill="var(--paper)" />

        {/* ================================================================
            SECTION 4 — 5 CLUSTERS & QUICK EXPLORATION
            ================================================================ */}
        <section
          aria-labelledby="categories-heading"
          className="relative z-10 bg-[var(--paper)] py-16 sm:py-20"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-8 md:px-14">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="font-[family-name:var(--font-mono)] text-xs font-bold tracking-[0.2em] text-[var(--magenta-deep)] uppercase">
                  Event Clusters
                </p>
                <h2 id="categories-heading" className="text-display-md mt-2 text-[var(--ink)]">
                  Explore all {eventsData.length} competitions
                </h2>
              </div>
              <Link
                href="/events"
                className="inline-flex min-h-11 items-center gap-1.5 text-sm font-bold text-[var(--blue)] hover:underline"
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
                      <h3 className="mt-3 max-w-full break-words font-[family-name:var(--font-display)] text-lg font-extrabold text-[var(--ink)]">
                        {category.name}
                      </h3>
                      <p className="mt-2 flex-1 text-sm text-[var(--muted)]">
                        {category.tagline}
                      </p>
                      <span className="mt-4 inline-flex items-center gap-1 text-xs font-bold tracking-wider text-[var(--blue)] uppercase group-hover:underline">
                        <span>Explore Cluster</span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                    </Card>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>

        <TornEdge fill="var(--paper)" flip />

        {/* Dual QR Codes & Rulebook Section */}
        <section
          aria-labelledby="qr-heading"
          className="relative z-10 bg-[var(--ivory)] py-16 sm:py-20"
        >
          <div className="mx-auto max-w-5xl px-4 sm:px-8 md:px-14">
            <div className="text-center">
              <p className="font-[family-name:var(--font-mono)] text-xs font-bold tracking-[0.2em] text-[var(--blue)] uppercase">
                Quick Access
              </p>
              <h2 id="qr-heading" className="text-display-md mt-2 text-[var(--ink)]">
                Register &amp; read the official rulebook
              </h2>
              <p className="mx-auto mt-2 max-w-2xl text-sm text-[var(--muted)] sm:text-base">
                One pass ({siteConfig.registrationFee.display} · {siteConfig.registrationFee.note})
                for all competitions. Scan directly or tap below before{" "}
                {siteConfig.registrationDeadline.display}.
              </p>
            </div>

            <div className="mt-10 grid justify-items-center gap-6 sm:grid-cols-2">
              <QRCard
                value={siteConfig.urls.registration}
                caption="SCAN TO REGISTER"
                ctaLabel={closed ? "Registration Portal" : "Open Registration"}
                initialDataUrl={regQrDataUrl}
                className="w-full max-w-xs"
              />
              <QRCard
                value={siteConfig.urls.rulebook}
                caption="SCAN FOR RULEBOOK"
                ctaLabel="Download Rulebook"
                initialDataUrl={rulebookQrDataUrl}
                className="w-full max-w-xs"
              />
            </div>
          </div>
        </section>

        {/* SDG Commitment Section */}
        <section
          aria-labelledby="sdg-heading"
          className="relative z-10 border-y border-[var(--ink)]/10 bg-[var(--paper)] py-16 sm:py-20"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-8 md:px-14">
            <div className="max-w-2xl">
              <p className="font-[family-name:var(--font-mono)] text-xs font-bold tracking-[0.2em] text-[var(--crimson-deep)] uppercase">
                Purpose &amp; Impact
              </p>
              <h2 id="sdg-heading" className="text-display-md mt-2 text-[var(--ink)]">
                Aligned with the UN Sustainable Development Goals
              </h2>
              <p className="mt-2 text-sm text-[var(--muted)] sm:text-base">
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
                      className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-[var(--radius-md)] font-[family-name:var(--font-display)] text-2xl font-extrabold text-[var(--ivory)]"
                    >
                      {sdg.number}
                    </span>
                    <div className="min-w-0">
                      <p className="font-[family-name:var(--font-mono)] text-xs font-bold text-[var(--muted)] uppercase">
                        SDG {sdg.number}
                      </p>
                      <h3 className="break-words font-[family-name:var(--font-display)] text-lg font-extrabold text-[var(--ink)]">
                        {sdg.title}
                      </h3>
                    </div>
                  </div>
                  <p className="mt-4 text-sm leading-relaxed text-[var(--muted)]">
                    {sdg.statement}
                  </p>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* Verified Accreditations */}
        {verifiedAccreditations.length > 0 ? (
          <section
            aria-labelledby="accreditations-heading"
            className="relative z-10 border-b border-[var(--ink)]/10 bg-[var(--ivory)] py-12"
          >
            <div className="mx-auto max-w-6xl px-4 sm:px-8 md:px-14">
              <h2
                id="accreditations-heading"
                className="text-center font-[family-name:var(--font-display)] text-sm font-extrabold tracking-widest text-[var(--muted)] uppercase"
              >
                {siteConfig.college} — Institutional Accreditations
              </h2>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-4">
                {verifiedAccreditations.map((acc) => (
                  <div
                    key={acc.id}
                    className="flex items-center gap-3 rounded-[var(--radius-md)] border border-[var(--ink)]/12 bg-[var(--paper)] px-4 py-2.5"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={acc.logo} alt={acc.title} className="h-8 w-auto" />
                    <div className="text-xs">
                      <p className="font-bold text-[var(--ink)]">{acc.title}</p>
                      {acc.subtitle ? <p className="text-[var(--muted)]">{acc.subtitle}</p> : null}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        ) : null}

        {/* FAQ, Explore & Leaderboard Preview */}
        <section
          aria-labelledby="faq-preview-heading"
          className="relative z-10 bg-[var(--ivory)] py-16 sm:py-20"
        >
          <div className="mx-auto grid max-w-6xl gap-10 px-4 sm:px-8 md:px-14 lg:grid-cols-12">
            <div className="min-w-0 lg:col-span-7">
              <div className="flex items-center gap-2 text-[var(--blue)]">
                <HelpCircle className="h-4 w-4" aria-hidden="true" />
                <span className="font-[family-name:var(--font-mono)] text-xs font-bold tracking-widest uppercase">
                  Essential Answers
                </span>
              </div>
              <h2 id="faq-preview-heading" className="text-display-md mt-2 text-[var(--ink)]">
                Frequently asked questions
              </h2>
              <div className="mt-6">
                <Accordion items={faqData.slice(0, 4)} defaultOpenIds={["eligibility"]} />
              </div>
              <div className="mt-4 flex flex-wrap gap-5">
                <Link
                  href="/faq"
                  className="inline-flex min-h-11 items-center gap-1.5 text-sm font-bold text-[var(--blue)] hover:underline"
                >
                  <span>View all FAQs</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  href="/hospitality"
                  className="inline-flex min-h-11 items-center gap-1.5 text-sm font-bold text-[var(--ink)] hover:underline"
                >
                  <span>Hospitality &amp; Arrival Guide</span>
                </Link>
              </div>
            </div>

            <div className="min-w-0 space-y-5 lg:col-span-5">
              <Card accentVar="var(--teal)" className="p-6">
                <p className="font-[family-name:var(--font-mono)] text-xs font-bold tracking-widest text-[var(--blue)] uppercase">
                  Explore &amp; Compete
                </p>
                <h3 className="mt-2 font-[family-name:var(--font-display)] text-2xl font-extrabold text-[var(--ink)]">
                  Campus Map &amp; Leaderboard
                </h3>
                <p className="mt-2 text-sm text-[var(--muted)]">
                  Locate seminar halls, open stages, and registration check-in on {siteConfig.venueFull},
                  or view approved college standings.
                </p>
                <div className="mt-5 flex flex-wrap gap-3">
                  <Link
                    href="/explore"
                    className="inline-flex min-h-11 items-center gap-1.5 rounded-[var(--radius-pill)] bg-[var(--ink)] px-5 py-2 text-sm font-semibold text-[var(--ivory)] hover:opacity-90"
                  >
                    <Compass className="h-4 w-4" aria-hidden="true" />
                    <span>Explore Campus</span>
                  </Link>
                  <Link
                    href="/leaderboard"
                    className="inline-flex min-h-11 items-center gap-1.5 rounded-[var(--radius-pill)] border border-[var(--ink)]/20 px-4 py-2 text-sm font-semibold text-[var(--ink)] hover:bg-[var(--paper)]"
                  >
                    <Trophy className="h-4 w-4" aria-hidden="true" />
                    <span>Leaderboard</span>
                  </Link>
                  <Link
                    href="/schedule"
                    className="inline-flex min-h-11 items-center gap-1.5 rounded-[var(--radius-pill)] border border-[var(--ink)]/20 px-4 py-2 text-sm font-semibold text-[var(--ink)] hover:bg-[var(--paper)]"
                  >
                    <BookOpen className="h-4 w-4" aria-hidden="true" />
                    <span>Schedule</span>
                  </Link>
                </div>
              </Card>

              <Card accentVar="var(--magenta)" className="bg-[var(--paper)] p-6">
                <p className="font-[family-name:var(--font-mono)] text-xs font-bold tracking-widest text-[var(--magenta-deep)] uppercase">
                  Official Helpline
                </p>
                <h3 className="mt-2 font-[family-name:var(--font-display)] text-xl font-extrabold text-[var(--ink)]">
                  Reach the {siteConfig.name} desk
                </h3>
                <ul className="mt-4 space-y-2.5 text-sm">
                  <li className="flex items-center gap-2.5">
                    <Phone className="h-4 w-4 shrink-0 text-[var(--blue)]" aria-hidden="true" />
                    <a
                      href={siteConfig.contact.enquiryPhone.tel}
                      className="font-semibold text-[var(--ink)] hover:underline"
                    >
                      {siteConfig.contact.enquiryPhone.display}
                    </a>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <Mail
                      className="h-4 w-4 shrink-0 text-[var(--magenta-deep)]"
                      aria-hidden="true"
                    />
                    <EmailAddress className="font-semibold text-[var(--ink)]" />
                  </li>
                  <li className="flex items-center gap-2.5">
                    <InstagramIcon className="h-4 w-4 shrink-0 text-[var(--purple)]" />
                    <a
                      href={siteConfig.contact.instagram.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-semibold text-[var(--ink)] hover:underline"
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
