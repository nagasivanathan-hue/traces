import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Badge, Card, EmailAddress } from "@/components/ui";
import { siteConfig } from "@/config/site";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Terms of Participation",
  description: `General terms of participation for ${siteConfig.name} 2027 at ${siteConfig.college}.`,
  path: "/legal/terms",
});

export default function TermsPage() {
  return (
    <main className="min-h-[70vh] bg-[var(--bg)] py-12 sm:py-16">
      <div className="mx-auto max-w-3xl px-4 sm:px-8">
        <Link
          href="/"
          className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-[var(--blue-text)] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to Home</span>
        </Link>

        <div className="mt-6">
          <Badge tone="ink">Legal · Owner-Reviewed Template</Badge>
          <h1 className="text-display-lg mt-3 text-[var(--text)]">Terms of Participation</h1>
          <p className="mt-2 text-sm text-[var(--text-muted)]">
            {siteConfig.name} 2027 · {siteConfig.presentedBy}, {siteConfig.college}
          </p>
        </div>

        <Card className="mt-8 space-y-6 p-6 sm:p-8">
          <section>
            <h2 className="font-[family-name:var(--font-display)] text-xl font-bold text-[var(--text)]">
              1. Eligibility &amp; Deadlines
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[var(--text-muted)]">
              {siteConfig.name} 2027 is open to eligible college students as specified in the
              official rulebook. Online registrations close on {siteConfig.registrationDeadline.display}{" "}
              (end of day IST). Registration fees follow the published schedule ({siteConfig.registrationFee.note}).
            </p>
          </section>

          <section>
            <h2 className="font-[family-name:var(--font-display)] text-xl font-bold text-[var(--text)]">
              2. Schedule &amp; Event Changes
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[var(--text-muted)]">
              {siteConfig.presentedBy} reserves the right to adjust stage timings, venue
              allocations, or competition formats when operationally necessary. Updates will be
              reflected on this site.
            </p>
          </section>

          <section>
            <h2 className="font-[family-name:var(--font-display)] text-xl font-bold text-[var(--text)]">
              3. Enquiries
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[var(--text-muted)]">
              Questions regarding rules or registration terms can be sent to{" "}
              <EmailAddress className="font-semibold text-[var(--text)]" /> or{" "}
              <a
                href={siteConfig.contact.enquiryPhone.tel}
                className="font-semibold text-[var(--blue-text)] hover:underline"
              >
                {siteConfig.contact.enquiryPhone.display}
              </a>
              .
            </p>
          </section>
        </Card>
      </div>
    </main>
  );
}
