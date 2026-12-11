import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { CampusExploreClient } from "@/components/explore/CampusExploreClient";
import { JsonLd } from "@/components/seo/JsonLd";
import { Badge, Card } from "@/components/ui";
import { siteConfig } from "@/config/site";
import { loadPublicSchedules, loadPublicVenues } from "@/lib/public-data";
import { buildBreadcrumbJsonLd, buildPageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = buildPageMetadata({
  title: "Explore Campus & Venues",
  description: `Interactive campus directory for ${siteConfig.venueFull} during ${siteConfig.name} 2027 — auditoriums, seminar halls, check-in desks, and visitor facilities.`,
  path: "/explore",
});

export default async function ExplorePage({
  searchParams,
}: {
  searchParams: Promise<{ venue?: string }>;
}) {
  const [params, slots, venues] = await Promise.all([
    searchParams,
    loadPublicSchedules(),
    loadPublicVenues(),
  ]);
  return (
    <>
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Explore Campus", path: "/explore" },
        ])}
      />
      <main className="min-h-[75vh] bg-[var(--bg)] py-12 sm:py-16">
        <div className="mx-auto max-w-6xl space-y-10 px-4 sm:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-3xl">
              <Badge tone="teal">Campus Explorer</Badge>
              <h1 className="text-display-lg mt-4 text-[var(--text)]">
                Explore {siteConfig.college}
              </h1>
              <p className="mt-3 text-base text-[var(--text-muted)] sm:text-lg">
                Search every auditorium, seminar hall, main stage Celebration spot, and support desk
                across {siteConfig.venueFull}.
              </p>
            </div>
            <Link
              href="/hospitality"
              className="inline-flex min-h-11 items-center gap-1.5 rounded-[var(--radius-pill)] border-2 border-[var(--border-strong)] px-5 py-2 text-sm font-semibold text-[var(--text)] hover:bg-[var(--blue)] hover:text-[var(--cream)]"
            >
              <span>Hospitality &amp; Arrival Guide</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <CampusExploreClient slots={slots} venues={venues} initialVenue={params.venue} />

          <Card className="bg-[var(--bg-alt)] p-6">
            <p className="text-sm text-[var(--text-muted)]">
              Looking for transit directions or full visitor guidelines? Visit the{" "}
              <Link href="/hospitality" className="font-bold text-[var(--blue-text)] hover:underline">
                Hospitality &amp; Visitor Guide
              </Link>{" "}
              or{" "}
              <Link href="/campus" className="font-bold text-[var(--blue-text)] hover:underline">
                Campus Guide overview
              </Link>
              .
            </p>
          </Card>
        </div>
      </main>
    </>
  );
}
