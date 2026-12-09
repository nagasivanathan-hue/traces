import Link from "next/link";
import { ArrowUpRight, Mail, MessageCircle, Phone } from "lucide-react";
import { FolkBorder, InstagramIcon, TracesWordmark } from "@/components/graphics";
import { EmailAddress, Marquee } from "@/components/ui";
import { getVerifiedAccreditations, siteConfig } from "@/config/site";
import { teamData } from "@/data/team";

export interface SiteFooterProps {
  enableRegistration?: boolean;
}

export function SiteFooter({ enableRegistration = false }: SiteFooterProps) {
  const verifiedAccreditations = getVerifiedAccreditations();
  const students = teamData.filter((m) => m.group === "Students in Charge");
  const faculty = teamData.filter((m) => m.group === "Faculty Coordinators");

  return (
    <footer className="relative overflow-hidden border-t border-[var(--ink)]/15 bg-[var(--paper)] pb-20 text-[var(--ink)] sm:pb-16">
      <FolkBorder side="top" />

      {/* Giant subtle wordmark watermark */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute right-0 -bottom-6 left-0 text-center font-[family-name:var(--font-display)] text-[clamp(4.5rem,18vw,13rem)] leading-none font-black tracking-tighter text-[var(--ink)]/[0.04] select-none"
      >
        TRACES &apos;27
      </span>

      <div className="relative z-10 mx-auto max-w-6xl px-4 py-12 sm:px-8 sm:py-16">
        <div className="grid gap-10 md:grid-cols-12">
          <div className="min-w-0 md:col-span-5">
            <div className="w-40">
              <TracesWordmark textured={false} label={`${siteConfig.name} 2027`} />
            </div>
            <p className="mt-4 text-sm font-bold text-[var(--ink)]">
              {siteConfig.presentedBy}
            </p>
            <p className="mt-1 text-sm text-[var(--muted)]">
              {siteConfig.college} (Since {siteConfig.since}) —{" "}
              <span className="italic">{siteConfig.motto}</span>
            </p>
            <p className="mt-3 text-sm font-semibold text-[var(--blue)]">
              {siteConfig.dates.display} · {siteConfig.venue}
            </p>

            <div className="mt-4">
              {enableRegistration ? (
                <Link
                  href="/register"
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-[var(--radius-pill)] bg-[var(--blue)] px-4 py-2 text-xs font-bold text-[var(--ivory)] hover:opacity-95"
                >
                  <span>Register Now</span>
                </Link>
              ) : (
                <a
                  href={siteConfig.urls.registration}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-[var(--radius-pill)] bg-[var(--blue)] px-4 py-2 text-xs font-bold text-[var(--ivory)] hover:opacity-95"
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
                  className="inline-flex items-center gap-1.5 rounded-[var(--radius-sm)] border border-[var(--ink)]/15 bg-[var(--ivory)] px-2.5 py-1 text-xs font-bold text-[var(--ink)]"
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
              <h2 className="font-[family-name:var(--font-display)] text-sm font-extrabold tracking-wider text-[var(--ink)] uppercase">
                Festival
              </h2>
              <ul className="mt-3 space-y-2 text-sm">
                <li>
                  <Link href="/events" className="text-[var(--muted)] hover:text-[var(--ink)] hover:underline">
                    Competitions
                  </Link>
                </li>
                <li>
                  <Link href="/schedule" className="text-[var(--muted)] hover:text-[var(--ink)] hover:underline">
                    Schedule
                  </Link>
                </li>
                <li>
                  <Link href="/explore" className="text-[var(--muted)] hover:text-[var(--ink)] hover:underline">
                    Explore Campus
                  </Link>
                </li>
                <li>
                  <Link href="/leaderboard" className="text-[var(--muted)] hover:text-[var(--ink)] hover:underline">
                    Leaderboard
                  </Link>
                </li>
                <li>
                  <Link href="/team" className="text-[var(--muted)] hover:text-[var(--ink)] hover:underline">
                    Organising Team
                  </Link>
                </li>
                <li>
                  <Link href="/hospitality" className="text-[var(--muted)] hover:text-[var(--ink)] hover:underline">
                    Hospitality
                  </Link>
                </li>
                <li>
                  <Link href="/proshows" className="text-[var(--muted)] hover:text-[var(--ink)] hover:underline">
                    Proshows
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h2 className="font-[family-name:var(--font-display)] text-sm font-extrabold tracking-wider text-[var(--ink)] uppercase">
                Portals &amp; Legal
              </h2>
              <ul className="mt-3 space-y-2 text-sm">
                <li>
                  <Link href="/lookup" className="text-[var(--muted)] hover:text-[var(--ink)] hover:underline">
                    Participant Lookup
                  </Link>
                </li>
                <li>
                  <Link href="/login" className="text-[var(--muted)] hover:text-[var(--ink)] hover:underline">
                    Participant Login
                  </Link>
                </li>
                <li>
                  <Link href="/dashboard" className="text-[var(--muted)] hover:text-[var(--ink)] hover:underline">
                    My Dashboard
                  </Link>
                </li>
                <li>
                  <Link href="/college-dashboard" className="text-[var(--muted)] hover:text-[var(--ink)] hover:underline">
                    College Delegation
                  </Link>
                </li>
                <li>
                  <Link href="/admin" className="text-[var(--muted)] hover:text-[var(--ink)] hover:underline">
                    Admin Console
                  </Link>
                </li>
                <li>
                  <Link href="/sponsors" className="text-[var(--muted)] hover:text-[var(--ink)] hover:underline">
                    Sponsors
                  </Link>
                </li>
                <li>
                  <Link href="/faq" className="text-[var(--muted)] hover:text-[var(--ink)] hover:underline">
                    FAQ
                  </Link>
                </li>
                <li>
                  <Link
                    href="/legal/code-of-conduct"
                    className="text-[var(--muted)] hover:text-[var(--ink)] hover:underline"
                  >
                    Code of Conduct
                  </Link>
                </li>
                <li>
                  <Link href="/legal/privacy" className="text-[var(--muted)] hover:text-[var(--ink)] hover:underline">
                    Privacy
                  </Link>
                </li>
                <li>
                  <Link href="/legal/terms" className="text-[var(--muted)] hover:text-[var(--ink)] hover:underline">
                    Terms
                  </Link>
                </li>
              </ul>
            </div>

            <div className="min-w-0 lg:col-span-1">
              <h2 className="font-[family-name:var(--font-display)] text-sm font-extrabold tracking-wider text-[var(--ink)] uppercase">
                Contact
              </h2>
              <ul className="mt-3 space-y-2.5 text-sm">
                <li className="flex items-center gap-2">
                  <Phone className="h-4 w-4 shrink-0 text-[var(--blue)]" aria-hidden="true" />
                  <a
                    href={siteConfig.contact.enquiryPhone.tel}
                    className="font-medium text-[var(--ink)] hover:underline"
                  >
                    {siteConfig.contact.enquiryPhone.display}
                  </a>
                </li>
                <li className="flex items-start gap-2">
                  <Mail className="mt-0.5 h-4 w-4 shrink-0 text-[var(--magenta-deep)]" aria-hidden="true" />
                  <EmailAddress className="break-words text-[var(--ink)]" />
                </li>
                <li className="flex items-center gap-2">
                  <InstagramIcon className="h-4 w-4 shrink-0 text-[var(--purple)]" />
                  <a
                    href={siteConfig.contact.instagram.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-medium text-[var(--ink)] hover:underline"
                  >
                    {siteConfig.contact.instagram.handle}
                  </a>
                </li>
                {siteConfig.contact.whatsapp.enabled ? (
                  <li className="flex items-center gap-2">
                    <MessageCircle className="h-4 w-4 shrink-0 text-[var(--teal)]" aria-hidden="true" />
                    <a
                      href={siteConfig.contact.whatsapp.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-medium text-[var(--ink)] hover:underline"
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
        <div className="mt-8 rounded-[var(--radius-md)] border border-[var(--ink)]/12 bg-[var(--ivory)] px-3 text-xs font-semibold text-[var(--ink)]">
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
          <div className="mt-8 border-t border-[var(--ink)]/12 pt-8">
            <p className="text-xs font-bold tracking-wider text-[var(--muted)] uppercase">
              Institutional Rankings &amp; Accreditations
            </p>
            <div className="mt-4 flex flex-wrap gap-3">
              {verifiedAccreditations.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center gap-2.5 rounded-[var(--radius-md)] border border-[var(--ink)]/12 bg-[var(--ivory)] px-3 py-2 text-xs"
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

        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-[var(--ink)]/12 pt-6 text-xs text-[var(--muted)]">
          <p>
            © 2027 {siteConfig.presentedBy}, {siteConfig.college}. All rights reserved.
          </p>
          <p>
            {siteConfig.name} — {siteConfig.tagline}
          </p>
        </div>
      </div>
    </footer>
  );
}
