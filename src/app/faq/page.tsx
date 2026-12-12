import type { Metadata } from "next";
import { Mail, MessageCircle, Phone } from "lucide-react";
import { FaqClient } from "@/components/faq/FaqClient";
import { JsonLd } from "@/components/seo/JsonLd";
import { Badge, Card, CopyButton, EmailAddress } from "@/components/ui";
import { buildFeeShortLine } from "@/config/pricing";
import { siteConfig } from "@/config/site";
import { getFeatureFlags } from "@/lib/flags";
import { loadPublicFaqs } from "@/lib/public-data";
import { buildBreadcrumbJsonLd, buildPageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = buildPageMetadata({
  title: "Frequently Asked Questions",
  description: `Answers to common questions about ${siteConfig.name} 2027 at ${siteConfig.venueFull}.`,
  path: "/faq",
});

export default async function FaqPage() {
  const flags = getFeatureFlags();
  const faqs = await loadPublicFaqs(flags.gstInclusive);
  return (
    <>
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "FAQ", path: "/faq" },
        ])}
      />
      <main className="min-h-[70vh] bg-[var(--bg)] py-12 sm:py-16">
        <div className="mx-auto max-w-4xl px-4 sm:px-8">
          <Badge tone="purple">Help &amp; Information</Badge>
          <h1 className="text-display-lg mt-4 text-[var(--text)]">
            Frequently Asked Questions
          </h1>
          <p className="mt-3 text-base text-[var(--text-muted)] sm:text-lg">
            Key details on participation, registration deadlines, and festival contacts for{" "}
            {siteConfig.name} 2027. {buildFeeShortLine(flags.gstInclusive)}
          </p>

          <div className="mt-10">
            <FaqClient items={faqs} />
          </div>

          <Card className="mt-10 bg-[var(--bg-alt)] p-6">
            <h2 className="font-[family-name:var(--font-display)] text-xl font-extrabold text-[var(--text)]">
              Still have a question?
            </h2>
            <p className="mt-2 text-sm text-[var(--text-muted)]">
              Reach the {siteConfig.presentedBy} team directly:
            </p>
            <div className="mt-4 flex flex-wrap gap-6 text-sm">
              <a
                href={siteConfig.contact.enquiryPhone.tel}
                className="inline-flex items-center gap-2 font-semibold text-[var(--blue-text)] hover:underline"
              >
                <Phone className="h-4 w-4" aria-hidden="true" />
                <span>{siteConfig.contact.enquiryPhone.display}</span>
              </a>
              <span className="inline-flex items-center gap-2 font-semibold text-[var(--text)]">
                <Mail className="h-4 w-4 text-[var(--magenta-text)]" aria-hidden="true" />
                <EmailAddress subject={`${siteConfig.name} 2027 Enquiry`} />
                <CopyButton value={siteConfig.contact.email} label="official email" />
              </span>
              {siteConfig.contact.whatsapp.enabled ? (
                <a
                  href={siteConfig.contact.whatsapp.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 font-semibold text-[var(--teal)] hover:underline"
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  <span>WhatsApp Support</span>
                </a>
              ) : null}
            </div>
          </Card>
        </div>
      </main>
    </>
  );
}
