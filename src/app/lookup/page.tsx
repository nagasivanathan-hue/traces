import type { Metadata } from "next";
import { LookupClient } from "@/components/lookup/LookupClient";
import { JsonLd } from "@/components/seo/JsonLd";
import { Badge } from "@/components/ui";
import { siteConfig } from "@/config/site";
import { buildBreadcrumbJsonLd, buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Participant Lookup",
  description: `Verify TRACES27-XXXXX participant IDs, digital passes, attendance status, and published achievements for ${siteConfig.name} 2027.`,
  path: "/lookup",
});

export default function LookupPage() {
  return (
    <>
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Participant Lookup", path: "/lookup" },
        ])}
      />
      <main className="min-h-[70vh] bg-[var(--ivory)] py-12 sm:py-16">
        <div className="mx-auto max-w-5xl space-y-8 px-4 sm:px-8">
          <div className="max-w-3xl">
            <Badge tone="blue">Pass Verification</Badge>
            <h1 className="text-display-lg mt-4 text-[var(--ink)]">
              Participant Lookup Portal
            </h1>
            <p className="mt-3 text-base text-[var(--muted)] sm:text-lg">
              Enter your unique participant ID (for example{" "}
              <code className="font-[family-name:var(--font-mono)] font-bold">TRACES27-00001</code>
              ) to verify pass validity or retrieve your digital identity card.
            </p>
          </div>

          <LookupClient />
        </div>
      </main>
    </>
  );
}
