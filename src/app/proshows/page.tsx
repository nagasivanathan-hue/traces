import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Calendar, MapPin, Mic2, ShieldCheck, Sparkles } from "lucide-react";
import { JsonLd } from "@/components/seo/JsonLd";
import { Badge, Card, EmptyState } from "@/components/ui";
import { isRegistrationClosed, siteConfig } from "@/config/site";
import { proshowsData } from "@/data/proshows";
import { getFeatureFlags } from "@/lib/flags";
import { loadPublicSchedules } from "@/lib/public-data";
import { buildBreadcrumbJsonLd, buildPageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = buildPageMetadata({
  title: "Proshows & Evening Stage",
  description: `Main Stage evening highlights, DJ / Concert, and Valedictory celebrations at ${siteConfig.name} 2027 (${siteConfig.dates.display}).`,
  path: "/proshows",
});

export default async function ProshowsPage() {
  const closed = isRegistrationClosed();
  const flags = getFeatureFlags();
  const registerHref = flags.newRegistration ? "/register" : siteConfig.urls.registration;
  const scheduleSlots = await loadPublicSchedules();
  const stageHighlights = scheduleSlots.filter(
    (slot) => slot.highlight && slot.venue === "Main Stage"
  );

  return (
    <>
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Proshows", path: "/proshows" },
        ])}
      />
      <main className="min-h-[70vh] bg-[var(--bg)] py-12 sm:py-16">
        <div className="mx-auto max-w-6xl space-y-12 px-4 sm:px-8">
          <section className="rounded-[var(--radius-xl)] border border-[var(--border-subtle)] bg-[var(--bg-alt)] p-6 text-[var(--text)] shadow-[var(--shadow-1)] sm:p-10">
            <Badge tone="gold">Main Stage Highlights</Badge>
            <h1 className="text-display-lg mt-4 text-[var(--text)]">
              Proshows &amp; Cultural Evenings
            </h1>
            <p className="mt-3 max-w-2xl text-base text-[var(--text-muted)] sm:text-lg">
              After day-long competitions across five cultural tracks, all colleges gather at the
              Main Stage for the Day 1 DJ / Concert night and Day 2 Valedictory Celebration.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              {!closed ? (
                flags.newRegistration ? (
                  <Link
                    href={registerHref}
                    className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius-pill)] bg-[linear-gradient(135deg,#FF2D9B,#FF8A1F,#FFC62E)] px-6 py-2.5 text-sm font-extrabold text-[var(--night)] shadow-[var(--shadow-magenta)] transition-colors hover:brightness-105"
                  >
                    <span>Register for TRACES &apos;27</span>
                  </Link>
                ) : (
                  <a
                    href={registerHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius-pill)] bg-[linear-gradient(135deg,#FF2D9B,#FF8A1F,#FFC62E)] px-6 py-2.5 text-sm font-extrabold text-[var(--night)] shadow-[var(--shadow-magenta)] transition-colors hover:brightness-105"
                  >
                    <span>Register for TRACES &apos;27</span>
                  </a>
                )
              ) : null}
              <Link
                href="/schedule"
                className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius-pill)] border-[1.5px] border-[var(--blue)] bg-transparent px-5 py-2.5 text-sm font-semibold text-[var(--blue-text)] transition-colors hover:bg-[var(--blue-tint)]"
              >
                <span>View 2-Day Schedule</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </section>

          {/* Confirmed Main Stage Slots from Schedule */}
          <section aria-labelledby="main-stage-slots-heading">
            <h2 id="main-stage-slots-heading" className="text-display-md text-[var(--text)]">
              Confirmed Main Stage Timings
            </h2>
            <div className="mt-6 grid gap-5 md:grid-cols-2">
              {stageHighlights.map((slot) => (
                <Card key={slot.id} accentVar="var(--gold)" className="p-6">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone="magenta">Day {slot.day}</Badge>
                    <Badge tone="paper">{slot.venue}</Badge>
                  </div>
                  <h3 className="mt-3 font-[family-name:var(--font-display)] text-2xl font-extrabold text-[var(--text)]">
                    {slot.title}
                  </h3>
                  <p className="mt-2 flex items-center gap-2 text-sm font-semibold text-[var(--blue-text)]">
                    <Calendar className="h-4 w-4" aria-hidden="true" />
                    <span>
                      {slot.day === 1 ? "Saturday, 23 Jan 2027" : "Sunday, 24 Jan 2027"} ·{" "}
                      {slot.timeDisplay}
                    </span>
                  </p>
                  <p className="mt-1 flex items-center gap-2 text-sm text-[var(--text-muted)]">
                    <MapPin className="h-4 w-4 text-[var(--magenta-text)]" aria-hidden="true" />
                    <span>{slot.venue}, {siteConfig.venue}</span>
                  </p>
                </Card>
              ))}
            </div>
          </section>

          {/* Guest Lineup (only displayed once confirmed by organisers) */}
          <section aria-labelledby="lineup-heading">
            <h2 id="lineup-heading" className="text-display-md text-[var(--text)]">
              Performing Artists &amp; Guest Lineup
            </h2>
            <div className="mt-6">
              {proshowsData.length === 0 ? (
                <EmptyState
                  icon={<Mic2 className="h-6 w-6" aria-hidden="true" />}
                  title="Guest & artist lineup releasing soon"
                  description="Official DJ / Concert artists and special guests for TRACES 2027 will be announced by Shristhi Cultural Association once confirmed."
                />
              ) : (
                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {proshowsData
                    .filter((show) => show.confirmed)
                    .map((show) => (
                      <Card key={show.id} accentVar="var(--magenta)" className="flex flex-col p-6">
                        <div className="flex items-center justify-between gap-2">
                          <Badge tone="ink">Day {show.day}</Badge>
                          {show.timeDisplay ? (
                            <span className="font-[family-name:var(--font-mono)] text-xs font-bold text-[var(--blue-text)]">
                              {show.timeDisplay}
                            </span>
                          ) : null}
                        </div>
                        <h3 className="mt-3 font-[family-name:var(--font-display)] text-xl font-extrabold text-[var(--text)]">
                          {show.title}
                        </h3>
                        {show.performer ? (
                          <p className="mt-1 text-sm font-bold text-[var(--magenta-text)]">
                            Featuring {show.performer}
                          </p>
                        ) : null}
                        {show.description ? (
                          <p className="mt-2 flex-1 text-sm text-[var(--text-muted)]">
                            {show.description}
                          </p>
                        ) : null}
                        <p className="mt-3 text-xs font-semibold text-[var(--text)]">
                          Venue: {show.venue}
                        </p>
                      </Card>
                    ))}
                </div>
              )}
            </div>
          </section>

          {/* Entry Rules */}
          <Card className="bg-[var(--bg-alt)] p-6">
            <div className="flex items-center gap-2 text-[var(--blue-text)]">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
              <h2 className="font-[family-name:var(--font-display)] text-xl font-extrabold text-[var(--text)]">
                Proshow &amp; Main Stage Entry Guidelines
              </h2>
            </div>
            <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm text-[var(--text-muted)]">
              <li>
                Admission to evening Main Stage celebrations is covered for verified{" "}
                {siteConfig.name} 2027 registrants.
              </li>
              <li>
                All participants must carry their valid college ID card and festival registration
                check-in pass.
              </li>
              <li>
                Follow the{" "}
                <Link href="/legal/code-of-conduct" className="font-semibold text-[var(--blue-text)] hover:underline">
                  Festival Code of Conduct
                </Link>{" "}
                and security volunteers’ instructions at Main Stage entry gates.
              </li>
            </ul>
            <p className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text)]">
              <Sparkles className="h-3.5 w-3.5 text-[var(--gold)]" aria-hidden="true" />
              <span>Look out for official reveals on {siteConfig.contact.instagram.handle}</span>
            </p>
          </Card>
        </div>
      </main>
    </>
  );
}
