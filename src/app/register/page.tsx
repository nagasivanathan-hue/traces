import type { Metadata } from "next";
import Link from "next/link";
import { and, asc, eq } from "drizzle-orm";
import { RegisterWizardClient, type ApprovedCollegeOption } from "@/components/register/RegisterWizardClient";
import { JsonLd } from "@/components/seo/JsonLd";
import { Badge, Card, RegistrationQrCard } from "@/components/ui";
import { buildFeeShortLine, MAX_EVENTS_PER_PARTICIPANT } from "@/config/pricing";
import { isRegistrationClosed, siteConfig } from "@/config/site";
import { isDatabaseConfigured } from "@/db";
import { withRlsContext } from "@/db/rls";
import * as schema from "@/db/schema";
import { getEnv } from "@/lib/env";
import { getFeatureFlags } from "@/lib/flags";
import { loadPublicEvents } from "@/lib/public-data";
import { buildBreadcrumbJsonLd, buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Register",
  description: `Register for ${siteConfig.name} (${siteConfig.dates.display}) at ${siteConfig.venueFull}. ${siteConfig.registrationFee.note}`,
  path: "/register",
});

export const dynamic = "force-dynamic";

async function loadApprovedColleges(): Promise<ApprovedCollegeOption[]> {
  const fallback: ApprovedCollegeOption[] = [
    { id: null, name: siteConfig.college, city: "Madurai" },
  ];
  if (!isDatabaseConfigured()) return fallback;
  try {
    const rows = await withRlsContext({ role: "anon" }, (tx) =>
      tx
        .select({
          id: schema.colleges.id,
          name: schema.colleges.name,
          city: schema.colleges.city,
        })
        .from(schema.colleges)
        .where(and(eq(schema.colleges.status, "approved"), eq(schema.colleges.active, true)))
        .orderBy(asc(schema.colleges.name))
    );
    return rows.length > 0 ? rows : fallback;
  } catch {
    return fallback;
  }
}

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ event?: string }>;
}) {
  const flags = getFeatureFlags();
  const env = getEnv();
  const closed = isRegistrationClosed();
  const params = await searchParams;
  const [approvedColleges, publicEvents] = await Promise.all([
    loadApprovedColleges(),
    loadPublicEvents(),
  ]);

  return (
    <>
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Register", path: "/register" },
        ])}
      />
      <main className="min-h-[70vh] bg-[var(--bg)] py-12 sm:py-16">
        <div className="mx-auto max-w-4xl space-y-8 px-4 sm:px-8">
          <div>
            <Badge tone={closed ? "crimson" : "gold"}>
              {closed
                ? `Registrations Closed (${siteConfig.registrationDeadline.display})`
                : `Deadline: ${siteConfig.registrationDeadline.display}`}
            </Badge>
            <h1 className="text-display-lg mt-4 text-[var(--text)]">
              Register for {siteConfig.name}
            </h1>
            <p className="mt-2 text-base text-[var(--text-muted)] sm:text-lg">
              {buildFeeShortLine(flags.gstInclusive)} {siteConfig.dates.display} at{" "}
              {siteConfig.venueFull}.
            </p>
          </div>

          {closed ? (
            <Card className="p-6">
              <h2 className="font-[family-name:var(--font-display)] text-xl font-extrabold text-[var(--text)]">
                Online registrations have closed
              </h2>
              <p className="mt-2 text-sm text-[var(--text-muted)]">
                For queries, reach the desk on {siteConfig.contact.enquiryPhone.display} or{" "}
                {siteConfig.contact.email}.
              </p>
            </Card>
          ) : (
            <div className="space-y-8">
              <RegisterWizardClient
                events={publicEvents}
                colleges={approvedColleges}
                maxEvents={MAX_EVENTS_PER_PARTICIPANT}
                gstInclusive={flags.gstInclusive}
                initialEventSlug={params.event}
                turnstileSiteKey={env.TURNSTILE_SITE_KEY || null}
              />

              <div className="flex flex-col items-center justify-between gap-6 rounded-[var(--radius-lg)] border border-[var(--border-soft)] bg-[var(--surface)] p-6 sm:flex-row">
                <div className="max-w-md space-y-2">
                  <Badge tone="gold">Quick Mobile Registration</Badge>
                  <h2 className="font-[family-name:var(--font-display)] text-xl font-extrabold text-[var(--ivory)]">
                    Scan to Register on Mobile
                  </h2>
                  <p className="text-xs leading-relaxed text-[var(--soft)]">
                    Use the official registration QR below or complete your registration right here on
                    this page for instant TB/TG/TU Participant ID issuance.
                  </p>
                </div>
                <RegistrationQrCard value={siteConfig.urls.qrRegistration} />
              </div>
            </div>
          )}
        </div>
      </main>
    </>
  );
}
