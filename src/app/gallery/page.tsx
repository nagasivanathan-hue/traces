import type { Metadata } from "next";
import { ArrowUpRight, Camera } from "lucide-react";
import { GalleryClient } from "@/components/gallery/GalleryClient";
import { InstagramIcon } from "@/components/graphics";
import { JsonLd } from "@/components/seo/JsonLd";
import { Badge, EmptyState } from "@/components/ui";
import { siteConfig } from "@/config/site";
import { galleryData } from "@/data/gallery";
import { buildBreadcrumbJsonLd, buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Gallery",
  description: `Festival highlights, stage moments, and campus memories from ${siteConfig.name} at ${siteConfig.college}.`,
  path: "/gallery",
});

export default function GalleryPage() {
  return (
    <>
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Gallery", path: "/gallery" },
        ])}
      />
      <main className="min-h-[70vh] bg-[var(--ivory)] py-12 sm:py-16">
        <div className="mx-auto max-w-6xl space-y-10 px-4 sm:px-8">
          <div className="max-w-3xl">
            <Badge tone="magenta">Memories &amp; Moments</Badge>
            <h1 className="text-display-lg mt-4 text-[var(--ink)]">
              Festival Gallery
            </h1>
            <p className="mt-3 text-base text-[var(--muted)] sm:text-lg">
              Celebrating stage energy, colour, and creative craft across{" "}
              {siteConfig.presentedBy} at {siteConfig.college}.
            </p>
          </div>

          {galleryData.length === 0 ? (
            <EmptyState
              icon={<Camera className="h-6 w-6" aria-hidden="true" />}
              title="Approved festival photos coming soon"
              description={`Official stage photography and edition highlights will be curated here. Follow ${siteConfig.contact.instagram.handle} on Instagram for announcements and reels.`}
              action={
                <a
                  href={siteConfig.contact.instagram.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius-pill)] bg-[var(--magenta-deep)] px-5 py-2.5 text-sm font-semibold text-[var(--ivory)] shadow-[var(--shadow-1)] hover:opacity-95"
                >
                  <InstagramIcon className="h-4 w-4" />
                  <span>Follow {siteConfig.contact.instagram.handle}</span>
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </a>
              }
            />
          ) : (
            <GalleryClient items={galleryData} />
          )}
        </div>
      </main>
    </>
  );
}
