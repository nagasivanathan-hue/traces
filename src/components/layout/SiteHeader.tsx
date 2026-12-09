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
        className="sticky top-0 z-[var(--z-nav)] border-b border-[var(--border-subtle)] bg-[var(--ivory)]/92 text-[var(--ink)] backdrop-blur-md transition-colors duration-[var(--dur-2)]"
      >
      {/* Top Announcement Marquee Bar */}
      <div className="dark-surface border-b border-[var(--ivory)]/15 bg-[var(--ink)] px-3 text-xs font-semibold text-[var(--ivory)]">
        <Marquee className="py-1.5">
          <span className="inline-flex items-center gap-2">
            <span className="rounded-[var(--radius-pill)] bg-[var(--gold)] px-2 py-0.5 font-[family-name:var(--font-mono)] text-[10px] font-extrabold text-[var(--ink)] uppercase">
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
            <div className="w-[104px] max-w-full sm:w-28">
              <TracesWordmark priority textured={false} label={`${siteConfig.name} 2027`} />
            </div>
            <span className="hidden rounded-[var(--radius-pill)] border border-[var(--border-subtle)] bg-[var(--paper)] px-2 py-0.5 font-[family-name:var(--font-mono)] text-xs font-bold text-[var(--ink)] sm:inline-block">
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
                      ? "bg-[var(--magenta-tint)] text-[var(--ink)] underline decoration-[var(--magenta-deep)] decoration-2 underline-offset-4"
                      : "text-[var(--ink)] hover:bg-[var(--paper)] hover:text-[var(--blue-hover)]"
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
                className="hidden min-h-11 items-center gap-1.5 rounded-[var(--radius-pill)] bg-[var(--magenta-deep)] px-4 py-2 text-sm font-semibold text-white shadow-[var(--shadow-magenta)] transition-colors hover:bg-[var(--magenta-press)] sm:inline-flex"
              >
                <span>Register Now</span>
              </Link>
            ) : (
              <a
                href={registerHref}
                target="_blank"
                rel="noopener noreferrer"
                className="hidden min-h-11 items-center gap-1.5 rounded-[var(--radius-pill)] bg-[var(--magenta-deep)] px-4 py-2 text-sm font-semibold text-white shadow-[var(--shadow-magenta)] transition-colors hover:bg-[var(--magenta-press)] sm:inline-flex"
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
              className="inline-flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface-card)] text-[var(--ink)] hover:bg-[var(--paper)]"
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
                      ? "bg-[var(--ink)] text-[var(--ivory)]"
                      : "text-[var(--ink)] hover:bg-[var(--paper)]"
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="mt-4 border-t border-[var(--ink)]/12 pt-4">
            <p className="px-3.5 pb-1.5 font-[family-name:var(--font-mono)] text-[11px] font-bold tracking-wider text-[var(--muted)] uppercase">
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
                        ? "bg-[var(--blue)] text-[var(--ivory)]"
                        : "text-[var(--ink)] hover:bg-[var(--paper)]"
                    )}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="mt-5 space-y-2.5 border-t border-[var(--ink)]/12 pt-4">
            {closed ? (
              <Badge tone="crimson">Registrations Closed</Badge>
            ) : enableRegistration ? (
              <Link
                href={registerHref}
                onClick={() => setDrawerOpen(false)}
                className="flex min-h-11 w-full items-center justify-center gap-2 rounded-[var(--radius-pill)] bg-[var(--blue)] px-5 py-2.5 text-sm font-semibold text-[var(--ivory)] shadow-[var(--shadow-1)]"
              >
                <span>Register for {siteConfig.name}</span>
              </Link>
            ) : (
              <a
                href={registerHref}
                target="_blank"
                rel="noopener noreferrer"
                className="flex min-h-11 w-full items-center justify-center gap-2 rounded-[var(--radius-pill)] bg-[var(--blue)] px-5 py-2.5 text-sm font-semibold text-[var(--ivory)] shadow-[var(--shadow-1)]"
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
                className="flex min-h-11 w-full items-center justify-center gap-2 rounded-[var(--radius-pill)] border-2 border-[var(--ink)] px-5 py-2 text-sm font-semibold text-[var(--ink)] hover:bg-[var(--ink)] hover:text-[var(--ivory)]"
              >
                <span>Official Rulebook</span>
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </a>
            ) : (
              <p className="rounded-[var(--radius-md)] border border-[var(--ink)]/15 bg-[var(--paper)] px-3 py-2 text-center text-xs text-[var(--muted)]">
                Combined rulebook PDF awaiting upload — per-event PDFs are on Events pages.
              </p>
            )}
          </div>

          <div className="mt-5 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--surface-card)] p-4 text-xs text-[var(--muted)]">
            <p className="font-bold text-[var(--ink)]">{siteConfig.dates.display}</p>
            <p className="mt-1">{siteConfig.venueFull}</p>
            <p className="mt-2 font-semibold text-[var(--crimson)]">
              Deadline: {siteConfig.registrationDeadline.display}
            </p>
          </div>
      </Drawer>
    </>
  );
}
