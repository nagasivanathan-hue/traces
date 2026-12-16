import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { JsonLd } from "@/components/seo/JsonLd";
import { MeetOurTeamSection } from "@/components/team/MeetOurTeamSection";
import { TeamCarouselClient } from "@/components/team/TeamCarouselClient";
import { Badge } from "@/components/ui";
import { siteConfig } from "@/config/site";
import { teamData } from "@/data/team";
import {
  loadClubRepresentatives,
  loadPublicEvents,
  loadPublicTeamProfiles,
} from "@/lib/public-data";
import { buildBreadcrumbJsonLd, buildPageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = buildPageMetadata({
  title: "Our Team",
  description: `Organising team, student coordinators, club representatives, and competition contacts for ${siteConfig.name} at ${siteConfig.college}.`,
  path: "/team",
});

export default async function TeamPage() {
  const [staffProfiles, publicEvents, clubRepresentatives] = await Promise.all([
    loadPublicTeamProfiles(),
    loadPublicEvents(),
    loadClubRepresentatives(),
  ]);

  return (
    <>
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Our Team", path: "/team" },
        ])}
      />
      <main className="min-h-[75vh] bg-[var(--bg)] py-12 sm:py-16">
        <div className="mx-auto max-w-6xl space-y-10 px-4 sm:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-3xl">
              <Badge tone="magenta">{siteConfig.collegeShort} · {siteConfig.presentedBy}</Badge>
              <h1 className="text-display-lg mt-4 text-[var(--text)]">
                Our Team
              </h1>
              <p className="mt-3 text-base text-[var(--text-muted)] sm:text-lg">
                Meet the student coordinators, faculty advisors, and competition leads organising{" "}
                {siteConfig.name} at {siteConfig.college}.
              </p>
            </div>
            <Link
              href="/contact"
              className="inline-flex min-h-11 items-center gap-1.5 text-sm font-bold text-[var(--blue-text)] hover:underline"
            >
              <span>Official Contact &amp; Helpdesk</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <TeamCarouselClient
            members={teamData}
            staffProfiles={staffProfiles}
            events={publicEvents}
          />

          <MeetOurTeamSection representatives={clubRepresentatives} />
        </div>
      </main>
    </>
  );
}
