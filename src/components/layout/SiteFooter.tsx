import Link from "next/link";
import { ArrowUpRight, Mail, MessageCircle, Phone } from "lucide-react";
import { FolkBorder, InstagramIcon, TracesWordmark } from "@/components/graphics";
import { ReplayIntroButton } from "@/components/home/ReplayIntroButton";
import { EmailAddress, Marquee } from "@/components/ui";
import { getVerifiedAccreditations, siteConfig } from "@/config/site";
import { teamData } from "@/data/team";

export interface SiteFooterProps {
  enableRegistration?: boolean;
  introEnabled?: boolean;
}

export function SiteFooter({
  enableRegistration = false,
  introEnabled = false,
}: SiteFooterProps) {
  const verifiedAccreditations = getVerifiedAccreditations();
  const students = teamData.filter((m) => m.group === "Students in Charge");
  const faculty = teamData.filter((m) => m.group === "Faculty Coordinators");

  return (
    <footer className="dark-surface relative overflow-hidden bg-[var(--night-deep)] pb-20 text-[var(--ivory)] sm:pb-16">
      <div className="festival-divider" />
      <FolkBorder side="top" />

      {/* Giant subtle wordmark watermark (purely graphical SVG) */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1200 180"
        className="pointer-events-none absolute right-0 -bottom-4 left-0 w-full select-none text-[var(--ivory)] opacity-[0.04]"
      >
        <text
          x="600"
          y="150"
          textAnchor="middle"
          fill="currentColor"
          fontSize="168"
          fontWeight="900"
          letterSpacing="-4"
        >
          TRACES &apos;27
        </text>
      </svg>

      <div className="relative z-10 mx-auto max-w-6xl px-4 py-12 sm:px-8 sm:py-16">
        <div className="grid gap-10 md:grid-cols-12">
          <div className="min-w-0 md:col-span-5">
            <div className="w-40">
              <TracesWordmark
                variant="reversed"
                textured={false}
                label={`${siteConfig.name} 2027`}
              />
            </div>
            <p className="mt-4 text-sm font-bold text-[var(--ivory)]">
              {siteConfig.presentedBy}
            </p>
            <p className="mt-1 text-sm text-[var(--ivory)]/75">
              {siteConfig.college} (Since {siteConfig.since}) —{" "}
              <span className="italic">{siteConfig.motto}</span>
            </p>
            <p className="mt-3 text-sm font-semibold text-[var(--gold)]">
              {siteConfig.dates.display} · {siteConfig.venue}
            </p>

            <div className="mt-4">
              {enableRegistration ? (
                <Link
                  href="/register"
                  style={{ backgroundImage: "var(--gradient-hot)" }}
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-[var(--radius-pill)] px-4 py-2 text-xs font-extrabold text-[var(--night)] shadow-[var(--glow-magenta)] transition-transform hover:-translate-y-0.5"
                >
                  <span>Register Now</span>
                </Link>
              ) : (
                <a
                  href={siteConfig.urls.registration}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ backgroundImage: "var(--gradient-hot)" }}
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-[var(--radius-pill)] px-4 py-2 text-xs font-extrabold text-[var(--night)] shadow-[var(--glow-magenta)] transition-transform hover:-translate-y-0.5"
                >
                  <span>Register Now</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              )}
            </div>

            <div className="mt-5 flex flex-wrap gap-2">
              {siteConfig.sdgs.map((sdg) => (
                <span
                  key={sdg.number}
                  className="inline-flex items-center gap-1.5 rounded-[var(--radius-sm)] border border-[var(--ivory)]/20 bg-[var(--surface)] px-2.5 py-1 text-xs font-bold text-[var(--ivory)]"
                >
                  <span
                    aria-hidden="true"
                    style={{ backgroundColor: sdg.cssVar }}
                    className="inline-block h-2.5 w-2.5 rounded-full"
                  />
                  <span>
                    SDG {sdg.number}: {sdg.title}
                  </span>
                </span>
              ))}
            </div>
          </div>

          <div className="grid min-w-0 grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1.4fr] md:col-span-7">
            <div className="min-w-0">
              <h2 className="font-[family-name:var(--font-display)] text-sm font-extrabold tracking-wider text-[var(--gold)] uppercase">
                Festival
              </h2>
              <ul className="mt-3 space-y-2 text-sm">
                <li>
                  <Link href="/events" className="text-[var(--ivory)]/80 hover:text-[var(--gold)] hover:underline">
                    Competitions
                  </Link>
                </li>
                <li>
                  <Link href="/schedule" className="text-[var(--ivory)]/80 hover:text-[var(--gold)] hover:underline">
                    Schedule
                  </Link>
                </li>
                <li>
                  <Link href="/explore" className="text-[var(--ivory)]/80 hover:text-[var(--gold)] hover:underline">
                    Explore Campus
                  </Link>
                </li>
                <li>
                  <Link href="/leaderboard" className="text-[var(--ivory)]/80 hover:text-[var(--gold)] hover:underline">
                    Leaderboard
                  </Link>
                </li>
                <li>
                  <Link href="/team" className="text-[var(--ivory)]/80 hover:text-[var(--gold)] hover:underline">
                    Organising Team
                  </Link>
                </li>
                <li>
                  <Link href="/hospitality" className="text-[var(--ivory)]/80 hover:text-[var(--gold)] hover:underline">
                    Hospitality
                  </Link>
                </li>
                <li>
                  <Link href="/proshows" className="text-[var(--ivory)]/80 hover:text-[var(--gold)] hover:underline">
                    Proshows
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h2 className="font-[family-name:var(--font-display)] text-sm font-extrabold tracking-wider text-[var(--gold)] uppercase">
                Portals &amp; Legal
              </h2>
              <ul className="mt-3 space-y-2 text-sm">
                <li>
                  <Link href="/lookup" className="text-[var(--ivory)]/80 hover:text-[var(--gold)] hover:underline">
                    Participant Lookup
                  </Link>
                </li>
                <li>
                  <Link href="/login" className="text-[var(--ivory)]/80 hover:text-[var(--gold)] hover:underline">
                    Participant Login
                  </Link>
                </li>
                <li>
                  <Link href="/dashboard" className="text-[var(--ivory)]/80 hover:text-[var(--gold)] hover:underline">
                    My Dashboard
                  </Link>
                </li>
                <li>
                  <Link href="/college-dashboard" className="text-[var(--ivory)]/80 hover:text-[var(--gold)] hover:underline">
                    College Delegation
                  </Link>
                </li>
                <li>
                  <Link href="/admin" className="text-[var(--ivory)]/80 hover:text-[var(--gold)] hover:underline">
                    Admin Console
                  </Link>
                </li>
                <li>
                  <Link href="/sponsors" className="text-[var(--ivory)]/80 hover:text-[var(--gold)] hover:underline">
                    Sponsors
                  </Link>
                </li>
                <li>
                  <Link href="/faq" className="text-[var(--ivory)]/80 hover:text-[var(--gold)] hover:underline">
                    FAQ
                  </Link>
                </li>
                <li>
                  <Link
                    href="/legal/code-of-conduct"
                    className="text-[var(--ivory)]/80 hover:text-[var(--gold)] hover:underline"
                  >
                    Code of Conduct
                  </Link>
                </li>
                <li>
                  <Link href="/legal/privacy" className="text-[var(--ivory)]/80 hover:text-[var(--gold)] hover:underline">
                    Privacy
                  </Link>
                </li>
                <li>
                  <Link href="/legal/terms" className="text-[var(--ivory)]/80 hover:text-[var(--gold)] hover:underline">
                    Terms
                  </Link>
                </li>
                <li>
                  <Link href="/legal/refund" className="text-[var(--ivory)]/80 hover:text-[var(--gold)] hover:underline">
                    Refund Policy
                  </Link>
                </li>
              </ul>
            </div>

            <div className="min-w-0 lg:col-span-1">
              <h2 className="font-[family-name:var(--font-display)] text-sm font-extrabold tracking-wider text-[var(--gold)] uppercase">
                Contact
              </h2>
              <ul className="mt-3 space-y-2.5 text-sm">
                <li className="flex items-center gap-2">
                  <Phone className="h-4 w-4 shrink-0 text-[var(--gold)]" aria-hidden="true" />
                  <a
                    href={siteConfig.contact.enquiryPhone.tel}
                    className="font-medium text-[var(--ivory)] hover:text-[var(--gold)] hover:underline"
                  >
                    {siteConfig.contact.enquiryPhone.display}
                  </a>
                </li>
                <li className="flex items-start gap-2">
                  <Mail className="mt-0.5 h-4 w-4 shrink-0 text-[var(--gold)]" aria-hidden="true" />
                  <EmailAddress className="break-words text-[var(--ivory)] hover:text-[var(--gold)]" />
                </li>
                <li className="flex items-center gap-2">
                  <InstagramIcon className="h-4 w-4 shrink-0 text-[var(--gold)]" />
                  <a
                    href={siteConfig.contact.instagram.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-medium text-[var(--ivory)] hover:text-[var(--gold)] hover:underline"
                  >
                    {siteConfig.contact.instagram.handle}
                  </a>
                </li>
                {siteConfig.contact.whatsapp.enabled ? (
                  <li className="flex items-center gap-2">
                    <MessageCircle className="h-4 w-4 shrink-0 text-[var(--mint)]" aria-hidden="true" />
                    <a
                      href={siteConfig.contact.whatsapp.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-medium text-[var(--ivory)] hover:text-[var(--gold)] hover:underline"
                    >
                      WhatsApp Desk
                    </a>
                  </li>
                ) : null}
              </ul>
            </div>
          </div>
        </div>

        {/* Scrolling Coordinator & Helpline Ticker */}
        <div className="mt-8 rounded-[var(--radius-md)] border border-[var(--ivory)]/15 bg-[var(--surface)] px-3 text-xs font-semibold text-[var(--ivory)]">
          <Marquee>
            <span>Helpline: {siteConfig.contact.enquiryPhone.display}</span>
            <span aria-hidden="true">·</span>
            <span>
              Student Coordinators: {students.map((s) => s.name).join(" · ")}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Faculty Coordinators: {faculty.map((f) => f.name).join(" · ")}
            </span>
          </Marquee>
        </div>

        {verifiedAccreditations.length > 0 ? (
          <div className="mt-8 border-t border-[var(--ivory)]/15 pt-8">
            <p className="text-xs font-bold tracking-wider text-[var(--ivory)]/75 uppercase">
              Institutional Rankings &amp; Accreditations
            </p>
            <div className="mt-4 flex flex-wrap gap-3">
              {verifiedAccreditations.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center gap-2.5 rounded-[var(--radius-md)] border border-[var(--ivory)]/20 bg-[var(--ivory)] px-3 py-2 text-xs text-[var(--ink)]"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={item.logo} alt={item.title} className="h-6 w-auto" />
                  <div>
                    <p className="font-bold text-[var(--ink)]">{item.title}</p>
                    {item.subtitle ? <p className="text-[var(--muted)]">{item.subtitle}</p> : null}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : null}

        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-[var(--ivory)]/15 pt-6 text-xs text-[var(--ivory)]/75">
          <p>
            © 2027 {siteConfig.presentedBy}, {siteConfig.college}. All rights reserved.
          </p>
          <div className="flex flex-wrap items-center gap-4">
            <ReplayIntroButton introEnabled={introEnabled} />
            <p>
              {siteConfig.name} — {siteConfig.tagline}
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}
