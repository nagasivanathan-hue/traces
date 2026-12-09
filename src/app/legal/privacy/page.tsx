import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Badge, Card, EmailAddress } from "@/components/ui";
import { siteConfig } from "@/config/site";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Privacy Notice",
  description: `Privacy notice for the official ${siteConfig.name} 2027 website.`,
  path: "/legal/privacy",
});

export default function PrivacyPage() {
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
          <h1 className="text-display-lg mt-3 text-[var(--text)]">Privacy Notice</h1>
          <p className="mt-2 text-sm text-[var(--text-muted)]">
            {siteConfig.name} 2027 · {siteConfig.presentedBy}, {siteConfig.college}
          </p>
        </div>

        <Card className="mt-8 space-y-6 p-6 sm:p-8">
          <section>
            <h2 className="font-[family-name:var(--font-display)] text-xl font-bold text-[var(--text)]">
              1. Participant &amp; Registration Data
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[var(--text-muted)]">
              {siteConfig.presentedBy} collects only the details required to verify participant
              eligibility, allocate unique competition IDs, and manage festival check-in (full name,
              date of birth, institution, department, year, mobile number, and optional email).
              Payment card or bank credentials are never stored on {siteConfig.name} servers.
            </p>
          </section>

          <section>
            <h2 className="font-[family-name:var(--font-display)] text-xl font-bold text-[var(--text)]">
              2. Lookup &amp; Local Storage
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[var(--text-muted)]">
              Shortlists and draft registration progress stay in browser storage until submitted.
              Participant lookup verifies only your Participant ID + Date of Birth and hides
              sensitive fields from public responses.
            </p>
          </section>

          <section>
            <h2 className="font-[family-name:var(--font-display)] text-xl font-bold text-[var(--text)]">
              3. Contact
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[var(--text-muted)]">
              For privacy questions regarding {siteConfig.name} 2027, email{" "}
              <EmailAddress className="font-semibold text-[var(--text)]" />.
            </p>
          </section>
        </Card>
      </div>
    </main>
  );
}
