import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { buildFeeShortLine } from "@/config/pricing";
import { Badge, Card, EmailAddress } from "@/components/ui";
import { siteConfig } from "@/config/site";
import { getFeatureFlags } from "@/lib/flags";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Refund & Cancellation Policy",
  description: `Official registration fee refund and cancellation policy for ${siteConfig.name} 2027 at ${siteConfig.college}.`,
  path: "/legal/refund",
});

export default function RefundPolicyPage() {
  const flags = getFeatureFlags();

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
          <h1 className="text-display-lg mt-3 text-[var(--text)]">
            Refund &amp; Cancellation Policy
          </h1>
          <p className="mt-2 text-sm text-[var(--text-muted)]">
            {siteConfig.name} 2027 · {siteConfig.presentedBy}, {siteConfig.college}
          </p>
        </div>

        <Card className="mt-8 space-y-6 p-6 sm:p-8">
          <section>
            <h2 className="font-[family-name:var(--font-display)] text-xl font-bold text-[var(--text)]">
              1. Registration Fee Structure
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[var(--text-muted)]">
              {buildFeeShortLine(flags.gstInclusive)} Registrations close on{" "}
              {siteConfig.registrationDeadline.display} (IST). Prior legacy registrants confirmed
              under earlier fee terms retain their grandfathered event entitlement.
            </p>
          </section>

          <section>
            <h2 className="font-[family-name:var(--font-display)] text-xl font-bold text-[var(--text)]">
              2. Cancellations &amp; Duplicate Payments
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[var(--text-muted)]">
              Once a competition slot and Participant ID are confirmed, registration fees are
              non-refundable in the case of participant non-attendance or disqualification. Any
              verified duplicate transaction caused by payment-gateway timeout will be reconciled
              and refunded back to the original payment method after organiser verification.
            </p>
          </section>

          <section>
            <h2 className="font-[family-name:var(--font-display)] text-xl font-bold text-[var(--text)]">
              3. Festival Cancellation by Organisers
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[var(--text-muted)]">
              If a specific paid competition is cancelled by {siteConfig.presentedBy} without a
              rescheduled slot, affected registrants will be notified via official channels for
              eligible fee adjustment or refund.
            </p>
          </section>

          <section>
            <h2 className="font-[family-name:var(--font-display)] text-xl font-bold text-[var(--text)]">
              4. Refund Support Contact
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[var(--text-muted)]">
              For payment reconciliation or refund queries, contact{" "}
              <EmailAddress
                subject={`${siteConfig.name} 2027 Payment / Refund Query`}
                className="font-semibold text-[var(--blue-text)]"
              />{" "}
              or call{" "}
              <a
                href={siteConfig.contact.enquiryPhone.tel}
                className="font-semibold text-[var(--blue-text)] hover:underline"
              >
                {siteConfig.contact.enquiryPhone.display}
              </a>{" "}
              with your gateway reference ID.
            </p>
          </section>
        </Card>
      </div>
    </main>
  );
}
