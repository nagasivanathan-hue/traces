"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight, Menu } from "lucide-react";
import { TracesWordmark } from "@/components/graphics";
import { Badge, Drawer, Marquee } from "@/components/ui";
import { isRegistrationClosed, siteConfig } from "@/config/site";
import { cn } from "@/lib/cn";

const DESKTOP_NAV = [
  { href: "/", label: "Home" },
  { href: "/events", label: "Events" },
  { href: "/schedule", label: "Schedule" },
  { href: "/explore", label: "Explore" },
  { href: "/leaderboard", label: "Leaderboard" },
  { href: "/team", label: "Team" },
  { href: "/hospitality", label: "Hospitality" },
  { href: "/lookup", label: "Lookup" },
  { href: "/login", label: "Login" },
] as const;

const DRAWER_PUBLIC_LINKS = [
  { href: "/", label: "Home" },
  { href: "/events", label: "Events & Clusters" },
  { href: "/schedule", label: "Schedule" },
  { href: "/proshows", label: "Proshows" },
  { href: "/explore", label: "Campus Map (Explore)" },
  { href: "/leaderboard", label: "Leaderboard & Results" },
  { href: "/team", label: "Organising Team" },
  { href: "/hospitality", label: "Hospitality & Rules" },
  { href: "/sponsors", label: "Sponsors & Partners" },
  { href: "/gallery", label: "Gallery" },
  { href: "/faq", label: "FAQ" },
  { href: "/about", label: "About TCE & Shristhi" },
  { href: "/contact", label: "Contact" },
] as const;

const DRAWER_PORTAL_LINKS = [
  { href: "/lookup", label: "Participant Lookup" },
  { href: "/login", label: "Participant Login" },
  { href: "/dashboard", label: "My Dashboard" },
  { href: "/college-dashboard", label: "College Delegation" },
  { href: "/admin", label: "Admin Console" },
] as const;

export interface SiteHeaderProps {
  enableRegistration?: boolean;
}

export function SiteHeader({ enableRegistration = false }: SiteHeaderProps) {
  const pathname = usePathname();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const closed = isRegistrationClosed();

  const registerHref = enableRegistration ? "/register" : siteConfig.urls.registration;

  return (
    <>
      <header
        className="sticky top-0 z-[var(--z-nav)] border-b border-[var(--border-soft)] bg-[var(--night)]/80 text-[var(--ivory)] backdrop-blur-md transition-colors duration-[var(--dur-2)]"
      >
      {/* Top Announcement Marquee Bar */}
      <div className="dark-surface border-b border-[var(--border-soft)] bg-[var(--night-deep)] px-3 text-xs font-semibold text-[var(--ivory)]">
        <Marquee className="py-1.5">
          <span className="inline-flex items-center gap-2">
            <span className="rounded-[var(--radius-pill)] bg-[var(--gold)] px-2 py-0.5 font-[family-name:var(--font-mono)] text-[10px] font-extrabold text-[var(--night)] uppercase">
              TRACES &apos;27
            </span>
            <span>{siteConfig.dates.display} · {siteConfig.venueFull}</span>
          </span>
          <span aria-hidden="true">•</span>
          <span>{siteConfig.prizePool} Prize Pool across 22 Competitions</span>
          <span aria-hidden="true">•</span>
          <span>
            {siteConfig.registrationFee.note} · Deadline {siteConfig.registrationDeadline.display}
          </span>
          <span aria-hidden="true">•</span>
          <span className="text-[var(--gold)]">
            ID &amp; DOB Lookup Ready · {siteConfig.dates.displayShort}
          </span>
        </Marquee>
      </div>

        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-2.5 sm:px-6 xl:px-8">
          <Link
            href="/"
            aria-label={`${siteConfig.name} 2027 Home`}
            className="flex min-w-0 shrink items-center gap-2 rounded-[var(--radius-md)] px-1 py-1 transition-colors"
          >
            <div className="w-[104px] max-w-full rounded-[var(--radius-sm)] bg-[var(--ivory)] px-2 py-1 sm:w-28">
              <TracesWordmark priority textured={false} label={`${siteConfig.name} 2027`} />
            </div>
            <span className="hidden rounded-[var(--radius-pill)] border border-[var(--border-strong)]/50 bg-[var(--raised)] px-2 py-0.5 font-[family-name:var(--font-mono)] text-xs font-bold text-[var(--ivory)] sm:inline-block">
              2027
            </span>
          </Link>

          <nav
            aria-label="Main navigation"
            className="hidden min-w-0 flex-wrap items-center justify-center gap-0.5 xl:flex"
          >
            {DESKTOP_NAV.map((item) => {
              const active =
                item.href === "/"
                  ? pathname === "/"
                  : pathname === item.href ||
                    pathname?.startsWith(`${item.href}/`) ||
                    (item.href === "/explore" && (pathname === "/campus" || pathname === "/visit")) ||
                    (item.href === "/leaderboard" && pathname === "/results");
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "inline-flex min-h-10 items-center rounded-[var(--radius-pill)] px-2.5 py-1.5 text-sm font-semibold transition-colors duration-[var(--dur-1)]",
                    active
                      ? "bg-[var(--raised)] text-[var(--ivory)] underline decoration-[var(--gold)] decoration-2 underline-offset-4"
                      : "text-[var(--soft)] hover:bg-[var(--surface)] hover:text-[var(--ivory)]"
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            {closed ? (
              <Badge tone="crimson" className="hidden sm:inline-flex">
                Registrations Closed
              </Badge>
            ) : enableRegistration ? (
              <Link
                href={registerHref}
                style={{ backgroundImage: "var(--gradient-hot)" }}
                className="hidden min-h-11 items-center gap-1.5 rounded-[var(--radius-pill)] px-4 py-2 text-sm font-extrabold text-[var(--night)] shadow-[var(--glow-magenta)] transition-transform hover:-translate-y-0.5 sm:inline-flex"
              >
                <span>Register Now</span>
              </Link>
            ) : (
              <a
                href={registerHref}
                target="_blank"
                rel="noopener noreferrer"
                style={{ backgroundImage: "var(--gradient-hot)" }}
                className="hidden min-h-11 items-center gap-1.5 rounded-[var(--radius-pill)] px-4 py-2 text-sm font-extrabold text-[var(--night)] shadow-[var(--glow-magenta)] transition-transform hover:-translate-y-0.5 sm:inline-flex"
              >
                <span>Register Now</span>
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </a>
            )}

            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open navigation menu"
              aria-expanded={drawerOpen}
              className="inline-flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-full border border-[var(--border-strong)]/60 bg-[var(--surface)] text-[var(--ivory)] hover:bg-[var(--raised)]"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      <Drawer
          open={drawerOpen}
          onClose={() => setDrawerOpen(false)}
          title={`${siteConfig.name} '27 Directory`}
        >
          <nav aria-label="Full navigation directory" className="flex flex-col gap-1">
            {DRAWER_PUBLIC_LINKS.map((item) => {
              const active =
                item.href === "/"
                  ? pathname === "/"
                  : pathname === item.href || pathname?.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setDrawerOpen(false)}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex min-h-10 items-center rounded-[var(--radius-md)] px-3.5 py-2 text-sm font-semibold transition-colors",
                    active
                      ? "bg-[var(--blue)] text-white"
                      : "text-[var(--soft)] hover:bg-[var(--raised)] hover:text-[var(--ivory)]"
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="mt-4 border-t border-[var(--border-soft)] pt-4">
            <p className="px-3.5 pb-1.5 font-[family-name:var(--font-mono)] text-[11px] font-bold tracking-wider text-[var(--dim)] uppercase">
              Participant &amp; Organizer Portals
            </p>
            <nav aria-label="Portal links" className="flex flex-col gap-1">
              {DRAWER_PORTAL_LINKS.map((item) => {
                const active = pathname === item.href || pathname?.startsWith(`${item.href}/`);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setDrawerOpen(false)}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex min-h-10 items-center rounded-[var(--radius-md)] px-3.5 py-2 text-sm font-semibold transition-colors",
                      active
                        ? "bg-[var(--blue)] text-white"
                        : "text-[var(--soft)] hover:bg-[var(--raised)] hover:text-[var(--ivory)]"
                    )}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="mt-5 space-y-2.5 border-t border-[var(--border-soft)] pt-4">
            {closed ? (
              <Badge tone="crimson">Registrations Closed</Badge>
            ) : enableRegistration ? (
              <Link
                href={registerHref}
                onClick={() => setDrawerOpen(false)}
                style={{ backgroundImage: "var(--gradient-hot)" }}
                className="flex min-h-11 w-full items-center justify-center gap-2 rounded-[var(--radius-pill)] px-5 py-2.5 text-sm font-extrabold text-[var(--night)] shadow-[var(--glow-magenta)]"
              >
                <span>Register for {siteConfig.name}</span>
              </Link>
            ) : (
              <a
                href={registerHref}
                target="_blank"
                rel="noopener noreferrer"
                style={{ backgroundImage: "var(--gradient-hot)" }}
                className="flex min-h-11 w-full items-center justify-center gap-2 rounded-[var(--radius-pill)] px-5 py-2.5 text-sm font-extrabold text-[var(--night)] shadow-[var(--glow-magenta)]"
              >
                <span>Register Now</span>
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </a>
            )}
            {siteConfig.urls.rulebook ? (
              <a
                href={siteConfig.urls.rulebook}
                target="_blank"
                rel="noopener noreferrer"
                className="flex min-h-11 w-full items-center justify-center gap-2 rounded-[var(--radius-pill)] border-[1.5px] border-[var(--ivory)]/60 px-5 py-2 text-sm font-semibold text-[var(--ivory)] hover:border-[var(--gold)] hover:bg-[var(--raised)]"
              >
                <span>Official Rulebook</span>
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </a>
            ) : (
              <p className="rounded-[var(--radius-md)] border border-[var(--border-soft)] bg-[var(--raised)] px-3 py-2 text-center text-xs text-[var(--soft)]">
                Combined rulebook PDF awaiting upload — per-event PDFs are on Events pages.
              </p>
            )}
          </div>

          <div className="mt-5 rounded-[var(--radius-md)] border border-[var(--border-soft)] bg-[var(--raised)] p-4 text-xs text-[var(--soft)]">
            <p className="font-bold text-[var(--ivory)]">{siteConfig.dates.display}</p>
            <p className="mt-1">{siteConfig.venueFull}</p>
            <p className="mt-2 font-semibold text-[var(--red)]">
              Deadline: {siteConfig.registrationDeadline.display}
            </p>
          </div>
      </Drawer>
    </>
  );
}
