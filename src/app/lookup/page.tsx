import type { Metadata } from "next";
import { LookupClient } from "@/components/lookup/LookupClient";
import { JsonLd } from "@/components/seo/JsonLd";
import { Badge } from "@/components/ui";
import { siteConfig } from "@/config/site";
import { getEnv } from "@/lib/env";
import { buildBreadcrumbJsonLd, buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = {
  ...buildPageMetadata({
    title: "Participant Lookup",
    description: `Verify your permanent TRACES '27 Participant ID and Date of Birth for event status and pass details.`,
    path: "/lookup",
  }),
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default function LookupPage() {
  const env = getEnv();
  const turnstileSiteKey = env.TURNSTILE_SITE_KEY || null;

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
            <Badge tone="blue">ID &amp; Date of Birth Verification</Badge>
            <h1 className="text-display-lg mt-4 text-[var(--ink)]">
              Participant Lookup Portal
            </h1>
            <p className="mt-3 text-base text-[var(--muted)] sm:text-lg">
              Enter your permanent Participant ID (for example{" "}
              <code className="font-[family-name:var(--font-mono)] font-bold">
                TRACESTONE_27_12345678
              </code>
              ) and your Date of Birth to view your registered competitions and event status.
            </p>
          </div>

          <LookupClient turnstileSiteKey={turnstileSiteKey} />
        </div>
      </main>
    </>
  );
}
