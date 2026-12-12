import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Mail, MapPin, MessageCircle, Phone, Users } from "lucide-react";
import { ContactFormClient } from "@/components/contact/ContactFormClient";
import { InstagramIcon } from "@/components/graphics";
import { JsonLd } from "@/components/seo/JsonLd";
import { Badge, Card, CopyButton, EmailAddress } from "@/components/ui";
import { siteConfig } from "@/config/site";
import { teamData } from "@/data/team";
import { visitData } from "@/data/visit";
import { getEnv } from "@/lib/env";
import { buildBreadcrumbJsonLd, buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Contact & Coordinators",
  description: `Official TRACES 2027 helpline, email (${siteConfig.contact.email}), Instagram (${siteConfig.contact.instagram.handle}), and student & faculty coordinator directory.`,
  path: "/contact",
});

export default function ContactPage() {
  const faculty = teamData.filter((m) => m.group === "Faculty Coordinators");
  const students = teamData.filter((m) => m.group === "Students in Charge");
  const env = getEnv();

  return (
    <>
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Contact", path: "/contact" },
        ])}
      />
      <main className="min-h-[70vh] bg-[var(--bg)] py-12 sm:py-16">
        <div className="mx-auto max-w-6xl space-y-12 px-4 sm:px-8">
          <div className="max-w-3xl">
            <Badge tone="blue">Official Desk</Badge>
            <h1 className="text-display-lg mt-4 text-[var(--text)]">
              Contact {siteConfig.name} 2027
            </h1>
            <p className="mt-3 text-base text-[var(--text-muted)] sm:text-lg">
              Reach out to {siteConfig.presentedBy} at {siteConfig.college} for registration support,
              sponsorships, event clarifications, or campus arrival guidance.
            </p>
          </div>

          {/* Primary Contact Channels */}
          <section aria-labelledby="channels-heading" className="grid gap-5 md:grid-cols-3">
            <Card accentVar="var(--blue)" className="p-6">
              <div className="flex items-center gap-2 text-[var(--blue-text)]">
                <Phone className="h-5 w-5" aria-hidden="true" />
                <h2 id="channels-heading" className="font-[family-name:var(--font-display)] text-lg font-extrabold text-[var(--text)]">
                  Official Helpline
                </h2>
              </div>
              <p className="mt-2 text-sm text-[var(--text-muted)]">
                Call directly for competition enquiries and registration assistance.
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <a
                  href={siteConfig.contact.enquiryPhone.tel}
                  className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius-pill)] bg-[var(--blue)] px-5 py-2 text-sm font-bold text-[var(--cream)] hover:opacity-95"
                >
                  <Phone className="h-4 w-4" aria-hidden="true" />
                  <span>{siteConfig.contact.enquiryPhone.display}</span>
                </a>
                <CopyButton
                  value={siteConfig.contact.enquiryPhone.display}
                  label="helpline phone number"
                />
              </div>
            </Card>

            <Card accentVar="var(--magenta)" className="p-6">
              <div className="flex items-center gap-2 text-[var(--magenta-text)]">
                <Mail className="h-5 w-5" aria-hidden="true" />
                <h2 className="font-[family-name:var(--font-display)] text-lg font-extrabold text-[var(--text)]">
                  Email Desk
                </h2>
              </div>
              <p className="mt-2 text-sm text-[var(--text-muted)]">
                For college contingents, sponsorship proposals, and rulebook clarifications.
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-2 text-sm font-bold text-[var(--text)]">
                <EmailAddress subject={`${siteConfig.name} 2027 Enquiry`} />
                <CopyButton value={siteConfig.contact.email} label="official email" />
              </div>
            </Card>

            <Card accentVar="var(--purple)" className="p-6">
              <div className="flex items-center gap-2 text-[var(--violet-text)]">
                <InstagramIcon className="h-5 w-5" />
                <h2 className="font-[family-name:var(--font-display)] text-lg font-extrabold text-[var(--text)]">
                  Social &amp; Announcements
                </h2>
              </div>
              <p className="mt-2 text-sm text-[var(--text-muted)]">
                Follow official updates, proshow reveals, and live stage stories.
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <a
                  href={siteConfig.contact.instagram.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius-pill)] border-2 border-[var(--border-strong)] px-4 py-2 text-sm font-bold text-[var(--text)] hover:bg-[var(--blue)] hover:text-[var(--cream)]"
                >
                  <span>{siteConfig.contact.instagram.handle}</span>
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </a>
                {siteConfig.contact.whatsapp.enabled ? (
                  <a
                    href={siteConfig.contact.whatsapp.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius-pill)] bg-[var(--aqua)] px-4 py-2 text-sm font-bold text-[var(--night)] font-bold"
                  >
                    <MessageCircle className="h-4 w-4" aria-hidden="true" />
                    <span>WhatsApp</span>
                  </a>
                ) : null}
              </div>
            </Card>
          </section>

          {/* Direct Enquiry Form (Turnstile + Rate Limited + mailto fallback) */}
          <ContactFormClient turnstileSiteKey={env.TURNSTILE_SITE_KEY ?? null} />

          {/* Organising Leadership */}
          <section aria-labelledby="organisers-heading" className="grid gap-6 md:grid-cols-2">
            <Card className="p-6">
              <div className="flex items-center gap-2 text-[var(--blue-text)]">
                <Users className="h-5 w-5" aria-hidden="true" />
                <h2 id="organisers-heading" className="font-[family-name:var(--font-display)] text-xl font-extrabold text-[var(--text)]">
                  Faculty Coordinators
                </h2>
              </div>
              <ul className="mt-4 space-y-3">
                {faculty.map((member) => (
                  <li
                    key={member.id}
                    className="rounded-[var(--radius-md)] bg-[var(--bg-alt)] px-4 py-3"
                  >
                    <p className="font-bold text-[var(--text)]">{member.name}</p>
                    <p className="text-xs text-[var(--text-muted)]">{member.role}</p>
                  </li>
                ))}
              </ul>
            </Card>

            <Card className="p-6">
              <div className="flex items-center gap-2 text-[var(--magenta-text)]">
                <Users className="h-5 w-5" aria-hidden="true" />
                <h2 className="font-[family-name:var(--font-display)] text-xl font-extrabold text-[var(--text)]">
                  Students in Charge
                </h2>
              </div>
              <ul className="mt-4 space-y-3">
                {students.map((member) => (
                  <li
                    key={member.id}
                    className="flex items-center gap-3 rounded-[var(--radius-md)] bg-[var(--bg-alt)] px-4 py-3"
                  >
                    {member.photoUrl ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={member.photoUrl}
                        alt={member.name}
                        className="h-11 w-11 shrink-0 rounded-full border border-[var(--border-strong)]/40 object-cover object-top"
                      />
                    ) : null}
                    <div>
                      <p className="font-bold text-[var(--text)]">{member.name}</p>
                      <p className="text-xs text-[var(--text-muted)]">{member.role}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </Card>
          </section>

          {/* Venue & Campus Navigation */}
          <Card className="bg-[var(--bg-alt)] p-6 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="font-[family-name:var(--font-mono)] text-xs font-bold tracking-widest text-[var(--blue-text)] uppercase">
                  Venue Address
                </p>
                <h2 className="mt-1 font-[family-name:var(--font-display)] text-2xl font-extrabold text-[var(--text)]">
                  {siteConfig.venueFull}
                </h2>
              </div>
              <div className="flex flex-wrap gap-3">
                <a
                  href={visitData.googleMapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-[var(--radius-pill)] bg-[var(--blue)] px-5 py-2 text-sm font-semibold text-[var(--cream)]"
                >
                  <MapPin className="h-4 w-4" aria-hidden="true" />
                  <span>Google Maps</span>
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </a>
                <Link
                  href="/campus"
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-[var(--radius-pill)] border-2 border-[var(--border-strong)] px-5 py-2 text-sm font-semibold text-[var(--text)] hover:bg-[var(--blue)] hover:text-[var(--cream)]"
                >
                  <span>Campus Guide</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </Card>
        </div>
      </main>
    </>
  );
}
