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
    <main className="min-h-[70vh] bg-[var(--ivory)] py-12 sm:py-16">
      <div className="mx-auto max-w-3xl px-4 sm:px-8">
        <Link
          href="/"
          className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-[var(--blue)] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to Home</span>
        </Link>

        <div className="mt-6">
          <Badge tone="ink">Legal</Badge>
          <h1 className="text-display-lg mt-3 text-[var(--ink)]">Privacy Notice</h1>
          <p className="mt-2 text-sm text-[var(--muted)]">
            {siteConfig.name} 2027 · {siteConfig.presentedBy}, {siteConfig.college}
          </p>
        </div>

        <Card className="mt-8 space-y-6 p-6 sm:p-8">
          <section>
            <h2 className="font-[family-name:var(--font-display)] text-xl font-bold text-[var(--ink)]">
              1. Information on this Website
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
              This informational site stores your &ldquo;My Events&rdquo; shortlist locally in
              your browser&apos;s <code className="font-[family-name:var(--font-mono)]">localStorage</code>{" "}
              so you can plan your festival schedule without creating an account.
            </p>
          </section>

          <section>
            <h2 className="font-[family-name:var(--font-display)] text-xl font-bold text-[var(--ink)]">
              2. External Registration Portal
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
              Participant registrations are processed through the official registration link
              provided by {siteConfig.presentedBy}. Please review any instructions presented on
              that form before submitting team or institutional details.
            </p>
          </section>

          <section>
            <h2 className="font-[family-name:var(--font-display)] text-xl font-bold text-[var(--ink)]">
              3. Contact
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
              For privacy questions regarding {siteConfig.name} 2027, email{" "}
              <EmailAddress className="font-semibold text-[var(--ink)]" />.
            </p>
          </section>
        </Card>
      </div>
    </main>
  );
}
