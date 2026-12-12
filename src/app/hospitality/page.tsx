import type { Metadata } from "next";
import { HospitalityTabsClient } from "@/components/hospitality/HospitalityTabsClient";
import { JsonLd } from "@/components/seo/JsonLd";
import { Badge } from "@/components/ui";
import { siteConfig } from "@/config/site";
import { buildBreadcrumbJsonLd, buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Hospitality & Visitor Guide",
  description: `Arrival instructions, registration check-in, campus rules, travel directions, and helpline details for ${siteConfig.name} 2027 at ${siteConfig.venueFull}.`,
  path: "/hospitality",
});

export default function HospitalityPage() {
  return (
    <>
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Hospitality", path: "/hospitality" },
        ])}
      />
      <main className="min-h-[75vh] bg-[var(--bg)] py-12 sm:py-16">
        <div className="mx-auto max-w-6xl space-y-10 px-4 sm:px-8">
          <div className="max-w-3xl">
            <Badge tone="purple">Visitor &amp; Participant Care</Badge>
            <h1 className="text-display-lg mt-4 text-[var(--text)]">
              Hospitality
            </h1>
            <p className="mt-3 text-base text-[var(--text-muted)] sm:text-lg">
              Arrival timings, pass policy, campus guidelines, and official helpdesk contacts for{" "}
              {siteConfig.name} 2027 ({siteConfig.dates.display}).
            </p>
          </div>

          <HospitalityTabsClient />
        </div>
      </main>
    </>
  );
}
