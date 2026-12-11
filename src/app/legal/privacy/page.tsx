import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { DeletionRequestClient } from "@/components/privacy/DeletionRequestClient";
import { Badge, Card, EmailAddress } from "@/components/ui";
import { siteConfig } from "@/config/site";
import { formatRetentionCutoffIst } from "@/lib/dpdp";
import { getEnv } from "@/lib/env";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Privacy Notice",
  description: `DPDP Act 2023 compliant privacy notice, data retention schedule, and self-serve erasure queue for ${siteConfig.name} 2027.`,
  path: "/legal/privacy",
});

export const dynamic = "force-dynamic";

export default function PrivacyPage() {
  const env = getEnv();
  const retentionDays = env.DATA_RETENTION_DAYS;
  const retentionCutoff = formatRetentionCutoffIst(retentionDays);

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
          <Badge tone="ink">DPDP Act 2023 · Owner-Reviewed Template</Badge>
          <h1 className="text-display-lg mt-3 text-[var(--text)]">Privacy Notice</h1>
          <p className="mt-2 text-sm text-[var(--text-muted)]">
            {siteConfig.name} 2027 · {siteConfig.presentedBy}, {siteConfig.college}
          </p>
        </div>

        <Card className="mt-8 space-y-6 p-6 sm:p-8">
          <section>
            <h2 className="font-[family-name:var(--font-display)] text-xl font-bold text-[var(--text)]">
              1. Minimal Participant &amp; Consent Collection (DPDP Act 2023)
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[var(--text-muted)]">
              {siteConfig.presentedBy} collects strictly the minimum fields required to verify
              intercollegiate eligibility, allocate unique Participant IDs, and run venue
              check-in (full name, date of birth, college, department, year, mobile number, and
              optional email) along with a versioned consent timestamp. Payment card or UPI PIN
              details are never stored on {siteConfig.name} servers.
            </p>
          </section>

          <section>
            <h2 className="font-[family-name:var(--font-display)] text-xl font-bold text-[var(--text)]">
              2. Lookup Isolation &amp; Cookieless Analytics
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[var(--text-muted)]">
              Registration drafts remain in browser session storage until paid checkout completes.
              Participant lookup verifies only Participant ID + Date of Birth, masks sensitive
              fields, enforces zero participant file downloads, and uses cookieless aggregate page
              metrics only (no advertising trackers or third-party cookies).
            </p>
          </section>

          <section>
            <h2 className="font-[family-name:var(--font-display)] text-xl font-bold text-[var(--text)]">
              3. Retention Schedule ({retentionDays} Days Post-Festival)
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[var(--text-muted)]">
              Personal participant identifiers (name, mobile, email, date of birth, department) are
              retained for{" "}
              <strong className="text-[var(--ivory)]">{retentionDays} days</strong> after the
              festival concludes and scheduled for automated redaction after{" "}
              <strong className="text-[var(--ivory)]">{retentionCutoff}</strong>, unless an
              authorised institutional accounting audit requires preserving anonymised payment
              reference totals.
            </p>
          </section>

          <section className="border-t border-[var(--border-strong)]/15 pt-5">
            <h2 className="font-[family-name:var(--font-display)] text-xl font-bold text-[var(--text)]">
              4. Self-Serve Erasure Request Queue
            </h2>
            <p className="mt-2 mb-4 text-sm leading-relaxed text-[var(--text-muted)]">
              Registered participants may submit an early erasure request using their Participant ID
              and Date of Birth. Approved requests redact personal identity fields while keeping
              college points and gateway settlement ledgers intact.
            </p>
            <DeletionRequestClient turnstileSiteKey={env.TURNSTILE_SITE_KEY || null} />
          </section>

          <section>
            <h2 className="font-[family-name:var(--font-display)] text-xl font-bold text-[var(--text)]">
              5. Grievance &amp; Privacy Contact
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[var(--text-muted)]">
              For privacy inquiries regarding {siteConfig.name} 2027, email{" "}
              <EmailAddress className="font-semibold text-[var(--text)]" /> or call{" "}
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
