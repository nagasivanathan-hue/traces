import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, CheckCircle2 } from "lucide-react";
import { asc, eq } from "drizzle-orm";
import { RegisterWizardClient, type ApprovedCollegeOption } from "@/components/register/RegisterWizardClient";
import { JsonLd } from "@/components/seo/JsonLd";
import { Badge, Card } from "@/components/ui";
import { buildFeeShortLine } from "@/config/pricing";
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
  description: `Register for ${siteConfig.name} 2027 (${siteConfig.dates.display}) at ${siteConfig.venueFull}. ${siteConfig.registrationFee.note}`,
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
        .where(eq(schema.colleges.status, "approved"))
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
  const [approvedColleges, publicEvents] = flags.newRegistration
    ? await Promise.all([loadApprovedColleges(), loadPublicEvents()])
    : [[], []];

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
              Register for {siteConfig.name} 2027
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
          ) : flags.newRegistration ? (
            <RegisterWizardClient
              events={publicEvents}
              colleges={approvedColleges}
              maxEvents={env.MAX_EVENTS_PER_PARTICIPANT}
              gstInclusive={flags.gstInclusive}
              initialEventSlug={params.event}
              turnstileSiteKey={env.TURNSTILE_SITE_KEY || null}
            />
          ) : (
            <Card accentVar="var(--blue)" className="space-y-4 p-6 sm:p-8">
              <div className="flex items-center gap-2 text-[var(--blue-text)]">
                <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
                <h2 className="font-[family-name:var(--font-display)] text-xl font-extrabold text-[var(--text)]">
                  Official Registration Form Active
                </h2>
              </div>
              <p className="text-sm text-[var(--text-muted)]">
                Complete your team and solo competition registration through the official{" "}
                {siteConfig.name} 2027 Google Form until online payment checkout opens.{" "}
                {siteConfig.registrationFee.note}
              </p>
              <div className="flex flex-wrap gap-3 pt-2">
                <a
                  href={siteConfig.urls.registration}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius-pill)] bg-[var(--blue)] px-6 py-2.5 text-sm font-semibold text-[var(--cream)] shadow-[var(--shadow-1)]"
                >
                  <span>Open Official Registration Form</span>
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </a>
                <Link
                  href="/events"
                  className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius-pill)] border-2 border-[var(--border-strong)] px-5 py-2 text-sm font-semibold text-[var(--text)] hover:bg-[var(--blue)] hover:text-[var(--cream)]"
                >
                  <span>Browse 22 Events &amp; Rulebooks</span>
                </Link>
              </div>
            </Card>
          )}
        </div>
      </main>
    </>
  );
}
