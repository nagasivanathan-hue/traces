import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Users } from "lucide-react";
import { JsonLd } from "@/components/seo/JsonLd";
import { Badge, Card, EmptyState, Stat } from "@/components/ui";
import { getVerifiedAccreditations, siteConfig } from "@/config/site";
import { teamData } from "@/data/team";
import { buildBreadcrumbJsonLd, buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "About & Organising Team",
  description: `Learn about ${siteConfig.name}, ${siteConfig.presentedBy}, and ${siteConfig.college} (Since ${siteConfig.since}).`,
  path: "/about",
});

export default function AboutPage() {
  const verifiedAccreditations = getVerifiedAccreditations();

  return (
    <>
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "About", path: "/about" },
        ])}
      />
      <main className="min-h-[70vh] bg-[var(--bg)] py-12 sm:py-16">
        <div className="mx-auto max-w-6xl space-y-16 px-4 sm:px-8">
          <section className="max-w-3xl">
            <Badge tone="ink">{siteConfig.collegeShort} · {siteConfig.presentedBy}</Badge>
            <h1 className="text-display-lg mt-4 text-[var(--text)]">
              About {siteConfig.name}
            </h1>
            <p className="mt-4 text-base leading-relaxed text-[var(--text-muted)] sm:text-lg">
              {siteConfig.name} is {siteConfig.descriptor.toLowerCase()} — a{" "}
              {siteConfig.subtitle.toLowerCase()} hosted at {siteConfig.college}, Madurai (Since{" "}
              {siteConfig.since}, guided by the motto{" "}
              <span className="italic text-[var(--text)]">&ldquo;{siteConfig.motto}&rdquo;</span>) and
              organised by {siteConfig.presentedBy}.
            </p>
            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Stat value="2 Days" label={siteConfig.dates.display} />
              <Stat value={siteConfig.prizePool} label="Total Prize Pool" />
              <Stat value="22" label="Cultural Competitions" />
              <Stat value={siteConfig.registrationFee.display} label={siteConfig.registrationFee.note} />
            </div>
          </section>

          <section aria-labelledby="about-sdgs">
            <h2 id="about-sdgs" className="text-display-md text-[var(--text)]">
              Values &amp; UN SDG Alignment
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-[var(--text-muted)] sm:text-base">
              Our programming supports student wellbeing, inclusive representation, and creative
              craft aligned with three Sustainable Development Goals.
            </p>
            <div className="mt-6 grid gap-5 md:grid-cols-3">
              {siteConfig.sdgs.map((sdg) => (
                <Card key={sdg.number} accentVar={sdg.cssVar} className="p-6">
                  <div className="flex items-center gap-3">
                    <span
                      style={{ backgroundColor: sdg.cssVar }}
                      className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[var(--radius-md)] font-[family-name:var(--font-display)] text-xl font-extrabold text-[var(--ivory)]"
                    >
                      {sdg.number}
                    </span>
                    <h3 className="font-[family-name:var(--font-display)] text-lg font-extrabold text-[var(--text)]">
                      {sdg.title}
                    </h3>
                  </div>
                  <p className="mt-3 text-sm text-[var(--text-muted)]">{sdg.statement}</p>
                </Card>
              ))}
            </div>
          </section>

          {verifiedAccreditations.length > 0 ? (
            <section aria-labelledby="about-accreditations">
              <h2 id="about-accreditations" className="text-display-md text-[var(--text)]">
                Institutional Accreditations
              </h2>
              <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {verifiedAccreditations.map((acc) => (
                  <Card key={acc.id} className="flex items-center gap-3 p-4">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={acc.logo} alt={acc.title} className="h-10 w-auto" />
                    <div>
                      <p className="font-bold text-[var(--text)]">{acc.title}</p>
                      {acc.subtitle ? (
                        <p className="text-xs text-[var(--text-muted)]">{acc.subtitle}</p>
                      ) : null}
                    </div>
                  </Card>
                ))}
              </div>
            </section>
          ) : null}

          <section aria-labelledby="about-team">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h2 id="about-team" className="text-display-md text-[var(--text)]">
                  Organising Team
                </h2>
                <p className="mt-2 text-sm text-[var(--text-muted)] sm:text-base">
                  Student office bearers and faculty coordinators of {siteConfig.presentedBy}.
                </p>
              </div>
              <Link
                href="/events"
                className="inline-flex min-h-11 items-center gap-1.5 text-sm font-bold text-[var(--blue-text)] hover:underline"
              >
                <span>Browse competitions</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>

            <div className="mt-6">
              {teamData.length === 0 ? (
                <EmptyState
                  icon={<Users className="h-6 w-6" aria-hidden="true" />}
                  title="Organising team directory publishing soon"
                  description="Confirmed student leads and category coordinator profiles will appear here ahead of the festival."
                />
              ) : (
                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                  {teamData.map((member) => (
                    <Card key={member.id} className="p-5">
                      {member.group ? (
                        <Badge tone="ink" className="mb-2">
                          {member.group}
                        </Badge>
                      ) : null}
                      <h3 className="font-[family-name:var(--font-display)] text-lg font-bold text-[var(--text)]">
                        {member.name}
                      </h3>
                      <p className="text-sm font-semibold text-[var(--magenta-text)]">
                        {member.role}
                      </p>
                      {member.department ? (
                        <p className="mt-1 text-xs text-[var(--text-muted)]">{member.department}</p>
                      ) : null}
                    </Card>
                  ))}
                </div>
              )}
            </div>
          </section>
        </div>
      </main>
    </>
  );
}
