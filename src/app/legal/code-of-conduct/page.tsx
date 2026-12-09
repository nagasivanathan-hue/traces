import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Badge, Card, EmailAddress } from "@/components/ui";
import { siteConfig } from "@/config/site";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Code of Conduct",
  description: `Participant code of conduct and campus guidelines for ${siteConfig.name} 2027 at ${siteConfig.college}.`,
  path: "/legal/code-of-conduct",
});

export default function CodeOfConductPage() {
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
          <Badge tone="ink">Campus Guidelines</Badge>
          <h1 className="text-display-lg mt-3 text-[var(--text)]">Code of Conduct</h1>
          <p className="mt-2 text-sm text-[var(--text-muted)]">
            {siteConfig.name} 2027 · {siteConfig.presentedBy}, {siteConfig.college}
          </p>
        </div>

        <Card className="mt-8 space-y-6 p-6 sm:p-8">
          <section>
            <h2 className="font-[family-name:var(--font-display)] text-xl font-bold text-[var(--text)]">
              1. Respectful &amp; Inclusive Stages
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[var(--text-muted)]">
              {siteConfig.name} welcomes students from across institutions on equal terms.
              Harassment, discrimination, or disruptive conduct in any form is not permitted on
              stage, backstage, or across campus venues.
            </p>
          </section>

          <section>
            <h2 className="font-[family-name:var(--font-display)] text-xl font-bold text-[var(--text)]">
              2. Campus Safety &amp; Institutional Policies
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[var(--text-muted)]">
              All participants and visitors must carry valid institutional photo ID cards and
              follow {siteConfig.college} security, safety, and stage-crew instructions at all
              times.
            </p>
          </section>

          <section>
            <h2 className="font-[family-name:var(--font-display)] text-xl font-bold text-[var(--text)]">
              3. Originality &amp; Fair Play
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[var(--text-muted)]">
              Submissions and performances must abide by the official rulebook published by{" "}
              {siteConfig.presentedBy}. Judges&apos; decisions and event coordinator rulings are
              final.
            </p>
          </section>

          <section className="border-t border-[var(--border-strong)]/10 pt-4 text-sm text-[var(--text-muted)]">
            <p>
              To report a concern during the festival, contact the helpline at{" "}
              <a
                href={siteConfig.contact.enquiryPhone.tel}
                className="font-semibold text-[var(--blue-text)] hover:underline"
              >
                {siteConfig.contact.enquiryPhone.display}
              </a>{" "}
              or email <EmailAddress className="font-semibold text-[var(--text)]" />.
            </p>
          </section>
        </Card>
      </div>
    </main>
  );
}
