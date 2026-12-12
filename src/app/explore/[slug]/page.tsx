import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight, Calendar, MapPin } from "lucide-react";
import { JsonLd } from "@/components/seo/JsonLd";
import { Badge, Card } from "@/components/ui";
import { siteConfig } from "@/config/site";
import { visitData } from "@/data/visit";
import { loadPublicVenues } from "@/lib/public-data";
import { buildBreadcrumbJsonLd, buildPageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

interface ExploreVenuePageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: ExploreVenuePageProps): Promise<Metadata> {
  const { slug } = await params;
  const venues = await loadPublicVenues();
  const venue = venues.find((v) => v.slug === slug);
  if (!venue) {
    return buildPageMetadata({
      title: "Campus Venue",
      description: `Campus venue directory at ${siteConfig.venueFull}.`,
      path: `/explore/${slug}`,
    });
  }
  return buildPageMetadata({
    title: venue.name,
    description:
      venue.description ||
      `${venue.name} at ${siteConfig.venueFull} — scheduled competitions and directions for ${siteConfig.name} 2027.`,
    path: `/explore/${venue.slug}`,
  });
}

export default async function ExploreVenuePage({ params }: ExploreVenuePageProps) {
  const { slug } = await params;
  const venues = await loadPublicVenues();
  const venue = venues.find((v) => v.slug === slug);

  if (!venue) {
    notFound();
  }

  return (
    <>
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Explore", path: "/explore" },
          { name: venue.name, path: `/explore/${venue.slug}` },
        ])}
      />
      <main className="min-h-[75vh] bg-[var(--bg)] py-12 sm:py-16">
        <div className="mx-auto max-w-5xl space-y-8 px-4 sm:px-8">
          <Link
            href="/explore"
            className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-[var(--blue-text)] hover:underline"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to Campus Explorer</span>
          </Link>

          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-3xl">
              <Badge tone="teal">{venue.locationNote || "TCE Campus Venue"}</Badge>
              <h1 className="text-display-lg mt-3 text-[var(--text)]">{venue.name}</h1>
              <p className="mt-2 text-base text-[var(--text-muted)] sm:text-lg">
                {venue.description ||
                  `Official festival venue on ${siteConfig.venueFull}. Signage and volunteer guides are posted from main entrance desks.`}
              </p>
            </div>
            <a
              href={visitData.googleMapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius-pill)] bg-[var(--blue)] px-5 py-2.5 text-sm font-bold text-[var(--cream)]"
            >
              <span>Campus Directions</span>
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </a>
          </div>

          {venue.photoUrl ? (
            <Card className="overflow-hidden p-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={venue.photoUrl}
                alt={`${venue.name} at ${siteConfig.college}`}
                className="h-64 w-full object-cover sm:h-80"
              />
            </Card>
          ) : (
            <Card className="border-dashed bg-[var(--bg-alt)] p-5 text-sm text-[var(--text-muted)]">
              <p className="flex items-center gap-2 font-semibold text-[var(--text)]">
                <MapPin className="h-4 w-4 text-[var(--blue-text)]" aria-hidden="true" />
                <span>Venue photograph &amp; exact block coordinates pending organizer upload.</span>
              </p>
            </Card>
          )}

          <Card accentVar="var(--blue)" className="space-y-4 p-6">
            <h2 className="font-[family-name:var(--font-display)] text-xl font-extrabold text-[var(--text)]">
              Scheduled Events at {venue.name}
            </h2>
            {venue.slots.length === 0 && venue.events.length === 0 ? (
              <p className="text-sm text-[var(--text-muted)]">
                No competition slots currently mapped to this venue.
              </p>
            ) : (
              <div className="space-y-3">
                {venue.slots.map((slot) => (
                  <div
                    key={slot.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-md)] bg-[var(--bg-alt)] p-4 text-sm"
                  >
                    <div>
                      <p className="font-bold text-[var(--text)]">{slot.title}</p>
                      <p className="mt-1 flex items-center gap-2 text-xs text-[var(--text-muted)]">
                        <Calendar className="h-3.5 w-3.5 text-[var(--blue-text)]" aria-hidden="true" />
                        <span>
                          Day {slot.day} ({slot.day === 2 ? "24 Jan 2027" : "23 Jan 2027"}) ·{" "}
                          {slot.timeDisplay}
                        </span>
                      </p>
                    </div>
                    {slot.eventSlug ? (
                      <Link
                        href={`/events/${slot.eventSlug}`}
                        className="inline-flex min-h-10 items-center rounded-[var(--radius-pill)] border border-[var(--border-strong)]/20 px-4 py-1.5 text-xs font-bold text-[var(--blue-text)] hover:bg-[var(--raised)]"
                      >
                        View Event Rules →
                      </Link>
                    ) : null}
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </main>
    </>
  );
}
