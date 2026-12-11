import type { Metadata } from "next";
import { ArrowUpRight, Handshake, Mail, Phone } from "lucide-react";
import { JsonLd } from "@/components/seo/JsonLd";
import { Badge, Card, EmailAddress, EmptyState } from "@/components/ui";
import { siteConfig } from "@/config/site";
import { sponsorProspectusUrl, sponsorsData, type SponsorTier } from "@/data/sponsors";
import { buildBreadcrumbJsonLd, buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Sponsors & Partners",
  description: `Official sponsors, institutional partners, and sponsorship enquiries for ${siteConfig.name} 2027 at ${siteConfig.college}.`,
  path: "/sponsors",
});

const TIER_LABELS: Record<SponsorTier, string> = {
  title: "Title Sponsors",
  "powered-by": "Powered By",
  associate: "Associate Sponsors",
  event: "Event Partners",
  media: "Media Partners",
  supporting: "Supporting Partners",
};

export default function SponsorsPage() {
  const tiers: SponsorTier[] = [
    "title",
    "powered-by",
    "associate",
    "event",
    "media",
    "supporting",
  ];

  return (
    <>
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Sponsors", path: "/sponsors" },
        ])}
      />
      <main className="min-h-[70vh] bg-[var(--bg)] py-12 sm:py-16">
        <div className="mx-auto max-w-6xl space-y-12 px-4 sm:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-3xl">
              <Badge tone="gold">Partnerships</Badge>
              <h1 className="text-display-lg mt-4 text-[var(--text)]">
                Sponsors &amp; Partners
              </h1>
              <p className="mt-3 text-base text-[var(--text-muted)] sm:text-lg">
                Brands and institutions supporting student culture, creativity, and the{" "}
                {siteConfig.prizePool} prize pool at {siteConfig.name} 2027.
              </p>
            </div>

            {sponsorProspectusUrl ? (
              <a
                href={sponsorProspectusUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius-pill)] bg-[var(--blue)] px-5 py-2.5 text-sm font-semibold text-[var(--cream)] shadow-[var(--shadow-1)]"
              >
                <span>Sponsorship Prospectus</span>
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </a>
            ) : null}
          </div>

          {sponsorsData.length === 0 ? (
            <EmptyState
              icon={<Handshake className="h-6 w-6" aria-hidden="true" />}
              title="Sponsor & partner roster releasing soon"
              description={`Confirmed partners for ${siteConfig.name} 2027 will be showcased here. Interested organisations can connect with our sponsorship team below.`}
            />
          ) : (
            <div className="space-y-10">
              {tiers.map((tier) => {
                const list = sponsorsData.filter((s) => s.tier === tier);
                if (list.length === 0) return null;
                return (
                  <section key={tier} aria-labelledby={`tier-${tier}`}>
                    <h2
                      id={`tier-${tier}`}
                      className="font-[family-name:var(--font-display)] text-2xl font-extrabold text-[var(--text)]"
                    >
                      {TIER_LABELS[tier]}
                    </h2>
                    <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                      {list.map((sponsor) => (
                        <Card key={sponsor.id} className="flex items-center gap-4 p-6">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={sponsor.logoUrl}
                            alt={sponsor.name}
                            className="h-12 w-auto shrink-0 object-contain"
                          />
                          <div>
                            <h3 className="font-[family-name:var(--font-display)] text-lg font-bold text-[var(--text)]">
                              {sponsor.name}
                            </h3>
                            {sponsor.websiteUrl ? (
                              <a
                                href={sponsor.websiteUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--blue-text)] hover:underline"
                              >
                                <span>Visit website</span>
                                <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                              </a>
                            ) : null}
                          </div>
                        </Card>
                      ))}
                    </div>
                  </section>
                );
              })}
            </div>
          )}

          <Card className="bg-[var(--bg-alt)] p-6 sm:p-8">
            <h2 className="font-[family-name:var(--font-display)] text-2xl font-extrabold text-[var(--text)]">
              Partner with {siteConfig.name} 2027
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-[var(--text-muted)] sm:text-base">
              Connect with {siteConfig.presentedBy} at {siteConfig.college} for stage
              partnerships, category sponsorships, and campus stalls.
            </p>
            <div className="mt-5 flex flex-wrap gap-6 text-sm">
              <span className="inline-flex items-center gap-2 font-semibold text-[var(--text)]">
                <Mail className="h-4 w-4 text-[var(--magenta-text)]" aria-hidden="true" />
                <EmailAddress subject={`${siteConfig.name} 2027 Sponsorship Enquiry`} />
              </span>
              <a
                href={siteConfig.contact.enquiryPhone.tel}
                className="inline-flex items-center gap-2 font-semibold text-[var(--blue-text)] hover:underline"
              >
                <Phone className="h-4 w-4" aria-hidden="true" />
                <span>{siteConfig.contact.enquiryPhone.display}</span>
              </a>
            </div>
          </Card>
        </div>
      </main>
    </>
  );
}
