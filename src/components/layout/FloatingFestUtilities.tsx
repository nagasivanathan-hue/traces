"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, Compass, MessageSquare, Phone, UserPlus } from "lucide-react";
import { RegistrationBucketDrawer } from "@/components/register/RegistrationBucketDrawer";
import { siteConfig } from "@/config/site";
import type { EventItem } from "@/data/events";

const HelpDeskWidget = dynamic(
  () => import("@/components/helpdesk/HelpDeskWidget").then((mod) => mod.HelpDeskWidget),
  { ssr: false }
);

export function FloatingFestUtilities({
  events = [],
}: {
  enableRegistration?: boolean;
  events?: EventItem[];
}) {
  const pathname = usePathname();
  const isAdminRoute = pathname?.startsWith("/admin");

  if (isAdminRoute) {
    return null;
  }

  return (
    <>
      {/* Mobile Quick Action Dock (4 balanced items: Register, Events, Lookup, Contact Us) */}
      <nav
        aria-label="Mobile quick fest bar"
        className="no-print dark-surface fixed inset-x-0 bottom-0 z-[var(--z-sticky)] grid grid-cols-4 gap-1.5 border-t border-[var(--gold)]/35 bg-[var(--night-deep)]/95 px-2 py-2 text-[var(--ivory)] backdrop-blur-md sm:hidden"
      >
        <Link
          href="/register"
          className="inline-flex min-h-10 items-center justify-center gap-1 rounded-[var(--radius-pill)] bg-[var(--maroon)] px-2 text-[11px] font-extrabold text-[var(--cream)] hover:bg-[var(--maroon-bright)]"
        >
          <UserPlus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Register</span>
        </Link>

        <Link
          href="/events"
          className="inline-flex min-h-10 items-center justify-center gap-1 rounded-[var(--radius-pill)] border border-[var(--ivory)]/20 bg-[var(--surface)] px-2 text-[11px] font-bold text-[var(--ivory)]"
        >
          <BookOpen className="h-3.5 w-3.5 shrink-0 text-[var(--gold)]" aria-hidden="true" />
          <span>Events</span>
        </Link>

        <Link
          href="/lookup"
          className="inline-flex min-h-10 items-center justify-center gap-1 rounded-[var(--radius-pill)] border border-[var(--ivory)]/20 bg-[var(--surface)] px-2 text-[11px] font-bold text-[var(--ivory)]"
        >
          <Compass className="h-3.5 w-3.5 shrink-0 text-[var(--aqua)]" aria-hidden="true" />
          <span>Lookup</span>
        </Link>

        <Link
          href="/contact"
          className="inline-flex min-h-10 items-center justify-center gap-1 rounded-[var(--radius-pill)] border border-[var(--gold)]/55 bg-[var(--ink)] px-2 text-[11px] font-bold text-[var(--gold)]"
        >
          <Phone className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Contact</span>
        </Link>
      </nav>

      {/* Desktop Floating Utilities — Left (Call + Contact Us) & Right (Pass Lookup) */}
      <aside
        aria-label="Quick helpline, contact and pass lookup"
        className="no-print pointer-events-none fixed inset-x-0 bottom-4 z-[var(--z-sticky)] hidden items-end justify-between px-5 sm:flex"
      >
        <div className="pointer-events-auto flex items-center gap-2">
          <a
            href={siteConfig.contact.enquiryPhone.tel}
            aria-label={`Call official TRACES helpline ${siteConfig.contact.enquiryPhone.display}`}
            className="dark-surface inline-flex h-11 w-11 items-center justify-center rounded-full border border-[var(--gold)]/80 bg-[var(--surface)] text-[var(--gold)] shadow-[var(--shadow-2)] transition-transform duration-150 hover:scale-105 hover:bg-[var(--raised)]"
          >
            <Phone className="h-4 w-4" aria-hidden="true" />
          </a>
          <Link
            href="/contact"
            className="dark-surface inline-flex min-h-11 items-center gap-1.5 rounded-full border border-[var(--gold)]/55 bg-[var(--surface)] px-4 py-2 text-xs font-bold text-[var(--ivory)] shadow-[var(--shadow-2)] transition-all duration-150 hover:-translate-y-0.5 hover:border-[var(--gold)] hover:bg-[var(--raised)]"
          >
            <MessageSquare className="h-3.5 w-3.5 text-[var(--gold)]" aria-hidden="true" />
            <span>Contact Us</span>
          </Link>
        </div>

        <Link
          href="/lookup"
          className="dark-surface pointer-events-auto inline-flex min-h-11 items-center gap-2 rounded-full border border-[var(--gold)]/80 bg-[var(--surface)] px-4 py-2 text-xs font-extrabold text-[var(--ivory)] shadow-[var(--shadow-2)] transition-all duration-150 hover:-translate-y-0.5 hover:bg-[var(--raised)]"
        >
          <Compass className="h-4 w-4 text-[var(--aqua)]" aria-hidden="true" />
          <span>Pass Lookup</span>
        </Link>
      </aside>

      <RegistrationBucketDrawer events={events} />
      <HelpDeskWidget />
    </>
  );
}
