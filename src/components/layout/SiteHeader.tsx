"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight, Menu } from "lucide-react";
import { TceLogo, TracesWordmark } from "@/components/graphics";
import { Badge, Drawer, Marquee } from "@/components/ui";
import { BRAND } from "@/config/brand";
import { isRegistrationClosed, siteConfig } from "@/config/site";
import type { AnnouncementItem } from "@/data/announcements";
import { cn } from "@/lib/cn";

const DESKTOP_NAV = [
  { href: "/", label: "Home" },
  { href: "/events", label: "Events" },
  { href: "/schedule", label: "Schedule" },
  { href: "/explore", label: "Campus" },
  { href: "/leaderboard", label: "Leaderboard" },
  { href: "/team", label: "Team" },
  { href: "/accommodation", label: "Stay" },
  { href: "/lookup", label: "Lookup" },
] as const;

const DRAWER_PUBLIC_LINKS = [
  { href: "/", label: "Home" },
  { href: "/events", label: "Events & Clusters" },
  { href: "/schedule", label: "Schedule" },
  { href: "/proshows", label: "Proshows" },
  { href: "/explore", label: "Campus & Venues" },
  { href: "/leaderboard", label: "Leaderboard & Results" },
  { href: "/team", label: "Meet Our Team" },
  { href: "/accommodation", label: "Accommodation" },
  { href: "/hospitality", label: "Hospitality & Rules" },
  { href: "/acknowledgements/music", label: "Music Acknowledgements" },
  { href: "/acknowledgements/dance", label: "Dance Acknowledgements" },
  { href: "/sponsors", label: "Sponsors & Partners" },
  { href: "/faq", label: "FAQ" },
  { href: "/about", label: "About TCE & Shristhi" },
  { href: "/contact", label: "Contact Us" },
] as const;

const DRAWER_PORTAL_LINKS = [
  { href: "/lookup", label: "Pass & ID Lookup" },
] as const;

function resolveAnnouncementHref(ann: AnnouncementItem): string {
  const txt = `${ann.title} ${ann.message}`.toLowerCase();
  if (txt.includes("accommodation") || txt.includes("stay") || txt.includes("hostel")) {
    return "/accommodation";
  }
  if (txt.includes("schedule") || txt.includes("timing")) return "/schedule";
  if (txt.includes("lookup") || txt.includes("id")) return "/lookup";
  if (txt.includes("register") || txt.includes("deadline") || txt.includes("531")) {
    return "/register";
  }
  return "/events";
}

export interface SiteHeaderProps {
  enableRegistration?: boolean;
  prizeBannerText?: string;
  eventCount?: number;
  announcements?: AnnouncementItem[];
}

export function SiteHeader({
  enableRegistration = false,
  prizeBannerText,
  eventCount = 22,
  announcements = [],
}: SiteHeaderProps) {
  const pathname = usePathname();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const closed = isRegistrationClosed();
  const registerHref = enableRegistration ? "/register" : "/register";

  return (
    <>
      <header className="sticky top-0 z-[var(--z-nav)] border-b border-[var(--border-soft)] bg-[var(--night)]/90 text-[var(--ivory)] backdrop-blur-md transition-colors duration-200">
        {/* Compact Clickable Continuous Announcement Ticker */}
        <div
          role="region"
          aria-label="Official festival announcements"
          className="dark-surface border-b border-[var(--gold)]/20 bg-[var(--night-deep)] px-3 py-1 text-xs font-medium text-[var(--ivory)]"
        >
          <Marquee>
            <Link
              href="/events"
              className="inline-flex items-center gap-2 transition-colors hover:text-[var(--gold)]"
            >
              <span className="rounded-[var(--radius-pill)] bg-[var(--gold)] px-2 py-0.5 font-[family-name:var(--font-brand-italic)] italic text-[11px] font-extrabold text-[var(--night)]">
                {BRAND.name}
              </span>
              <span>
                {siteConfig.dates.display} · {siteConfig.collegeShort}, Madurai
              </span>
            </Link>

            {announcements.map((ann) => (
              <Link
                key={ann.id}
                href={resolveAnnouncementHref(ann)}
                className="inline-flex items-center gap-1.5 text-[var(--ivory)] transition-colors hover:text-[var(--gold)] hover:underline"
              >
                <span className="rounded-[var(--radius-pill)] border border-[var(--rose)]/50 bg-[var(--maroon)]/70 px-1.5 py-0.5 text-[10px] font-bold tracking-wider text-[var(--cream)] uppercase">
                  Notice
                </span>
                <span>{ann.title}</span>
              </Link>
            ))}

            <Link
              href="/events"
              className="text-[var(--soft)] transition-colors hover:text-[var(--gold)] hover:underline"
            >
              {prizeBannerText || "Prizes TBA"} across {eventCount} Competitions
            </Link>

            <Link
              href="/register"
              className="text-[var(--gold)] transition-colors hover:underline"
            >
              {siteConfig.registrationFee.note} · Deadline {siteConfig.registrationDeadline.display}
            </Link>

            <Link
              href="/lookup"
              className="text-[var(--aqua)] transition-colors hover:underline"
            >
              ID &amp; DOB Pass Lookup Ready
            </Link>

            <Link
              href="/accommodation"
              className="text-[var(--soft)] transition-colors hover:text-[var(--gold)] hover:underline"
            >
              Accommodation Desk: {siteConfig.contact.enquiryPhone.display}
            </Link>
          </Marquee>
        </div>

        {/* Compact Single-Row Navigation */}
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-2 px-3 sm:gap-3 sm:px-6 lg:px-8">
          {/* Left: TCE & TRACES Branding */}
          <Link
            href="/"
            aria-label={`${BRAND.name} Home`}
            className="flex min-w-0 shrink items-center gap-1.5 rounded-[var(--radius-md)] py-1 transition-opacity hover:opacity-95 sm:gap-2"
          >
            <TceLogo size="sm" className="shrink-0" />
            <span aria-hidden="true" className="hidden h-5 w-px bg-[var(--gold)]/30 sm:inline-block" />
            <div className="w-[78px] shrink-0 sm:w-[104px]">
              <TracesWordmark textured={false} sizes="112px" label={BRAND.name} priority />
            </div>
          </Link>

          {/* Center: Single-Row Desktop Navigation (zero wrap, zero desktop hamburger) */}
          <nav
            aria-label="Main navigation"
            className="hidden min-w-0 flex-1 items-center justify-center gap-0.5 lg:flex"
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
                    "relative inline-flex min-h-9 items-center whitespace-nowrap rounded-[var(--radius-pill)] px-3 py-1.5 text-[13px] font-semibold transition-all duration-150",
                    active
                      ? "bg-[var(--raised)] text-[var(--gold)] shadow-[inset_0_0_0_1px_rgba(245,182,66,0.35)]"
                      : "text-[var(--soft)] hover:bg-[var(--surface)] hover:text-[var(--ivory)]"
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Right: Prominent Register Now CTA + Mobile-Only Menu Trigger */}
          <div className="flex shrink-0 items-center gap-2">
            {closed ? (
              <Badge tone="crimson" className="hidden sm:inline-flex">
                Registrations Closed
              </Badge>
            ) : (
              <Link
                href={registerHref}
                style={{ backgroundImage: "var(--gradient-ember)" }}
                className="hidden min-h-10 items-center gap-1.5 whitespace-nowrap rounded-[var(--radius-pill)] px-4 py-1.5 text-xs font-extrabold text-[var(--night)] shadow-[var(--glow-ember)] transition-transform duration-150 hover:-translate-y-0.5 sm:inline-flex sm:px-5 sm:text-sm"
              >
                <span>Register Now</span>
              </Link>
            )}

            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open navigation menu"
              aria-expanded={drawerOpen}
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[var(--border-strong)]/60 bg-[var(--surface)] text-[var(--ivory)] transition-colors hover:border-[var(--gold)] hover:bg-[var(--raised)] lg:hidden"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      <Drawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title={`${BRAND.name} Directory`}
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
                    ? "bg-[var(--blue)] text-[var(--cream)]"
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
            Participant Portal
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
                      ? "bg-[var(--blue)] text-[var(--cream)]"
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
          ) : (
            <Link
              href={registerHref}
              onClick={() => setDrawerOpen(false)}
              className="flex min-h-11 w-full items-center justify-center gap-2 rounded-[var(--radius-pill)] bg-[var(--maroon)] px-5 py-2.5 text-sm font-extrabold text-[var(--cream)] hover:bg-[var(--maroon-bright)]"
            >
              <span>Register for {siteConfig.name}</span>
            </Link>
          )}
          <Link
            href="/events"
            onClick={() => setDrawerOpen(false)}
            className="flex min-h-11 w-full items-center justify-center gap-2 rounded-[var(--radius-pill)] border-[1.5px] border-[var(--ivory)]/60 px-5 py-2 text-sm font-semibold text-[var(--ivory)] hover:border-[var(--gold)] hover:bg-[var(--raised)]"
          >
            <span>Browse Events &amp; Rulebooks</span>
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </Link>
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
