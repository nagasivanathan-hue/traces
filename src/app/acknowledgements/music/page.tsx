import type { Metadata } from "next";
import { AcknowledgementLookupClient } from "@/components/acknowledgements/AcknowledgementLookupClient";
import { JsonLd } from "@/components/seo/JsonLd";
import { BRAND } from "@/config/brand";
import { buildBreadcrumbJsonLd, buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Music Acknowledgements",
  description: `Retrieve your official Music competition acknowledgement PDF for ${BRAND.name} using your Registration ID and Date of Birth.`,
  path: "/acknowledgements/music",
});

export default function MusicAcknowledgementsPage() {
  return (
    <>
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Lookup", path: "/lookup" },
          { name: "Music Acknowledgements", path: "/acknowledgements/music" },
        ])}
      />
      <main className="min-h-[75vh] bg-[var(--bg)] py-12 sm:py-16">
        <div className="mx-auto max-w-4xl px-4 sm:px-8">
          <AcknowledgementLookupClient
            category="music"
            title="Music Acknowledgements"
            subtitle="Download your verified TRACES’27 Music Club audio/stage acknowledgement PDF using your Registration ID and Date of Birth."
          />
        </div>
      </main>
    </>
  );
}
