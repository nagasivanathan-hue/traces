"use client";

import Link from "next/link";
import { BookOpen, Compass, Phone, UserPlus } from "lucide-react";
import { siteConfig } from "@/config/site";

export function FloatingFestUtilities({
  enableRegistration = false,
}: {
  enableRegistration?: boolean;
}) {
  const registerHref = enableRegistration ? "/register" : siteConfig.urls.registration;
  const rulebookHref = siteConfig.urls.rulebook;

  return (
    <>
      {/* Mobile Sticky Action Bar (Register + Rulebook + Call) */}
      <nav
        aria-label="Mobile quick fest bar"
        className="no-print dark-surface fixed inset-x-0 bottom-0 z-[var(--z-sticky)] grid grid-cols-3 gap-2 border-t border-[var(--gold)]/35 bg-[var(--night-deep)]/95 px-3 py-2 text-[var(--ivory)] backdrop-blur-md sm:hidden"
      >
        {enableRegistration ? (
          <Link
            href="/register"
            style={{ backgroundImage: "var(--gradient-hot)" }}
            className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-[var(--radius-pill)] px-2 text-xs font-extrabold text-[var(--night)]"
          >
            <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Register</span>
          </Link>
        ) : (
          <a
            href={registerHref}
            target="_blank"
            rel="noopener noreferrer"
            style={{ backgroundImage: "var(--gradient-hot)" }}
            className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-[var(--radius-pill)] px-2 text-xs font-extrabold text-[var(--night)]"
          >
            <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Register</span>
          </a>
        )}

        {rulebookHref ? (
          <a
            href={rulebookHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-[var(--radius-pill)] border border-[var(--ivory)]/25 bg-[var(--surface)] px-2 text-xs font-bold text-[var(--ivory)]"
          >
            <BookOpen className="h-3.5 w-3.5 text-[var(--gold)]" aria-hidden="true" />
            <span>Rulebook</span>
          </a>
        ) : (
          <Link
            href="/events"
            className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-[var(--radius-pill)] border border-[var(--ivory)]/25 bg-[var(--surface)] px-2 text-xs font-bold text-[var(--ivory)]"
          >
            <BookOpen className="h-3.5 w-3.5 text-[var(--gold)]" aria-hidden="true" />
            <span>Rules</span>
          </Link>
        )}

        <a
          href={siteConfig.contact.enquiryPhone.tel}
          aria-label={`Call official TRACES helpline ${siteConfig.contact.enquiryPhone.display}`}
          className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-[var(--radius-pill)] border border-[var(--gold)]/60 bg-[var(--ink)] px-2 text-xs font-bold text-[var(--gold)]"
        >
          <Phone className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Call</span>
        </a>
      </nav>

      {/* Desktop Floating Utilities */}
      <aside
        aria-label="Quick helpline and pass lookup"
        className="no-print pointer-events-none fixed inset-x-0 bottom-4 z-[var(--z-sticky)] hidden items-end justify-between px-6 sm:flex"
      >
        <a
          href={siteConfig.contact.enquiryPhone.tel}
          aria-label={`Call official TRACES helpline ${siteConfig.contact.enquiryPhone.display}`}
          className="dark-surface pointer-events-auto inline-flex h-12 w-12 items-center justify-center rounded-full border-2 border-[var(--gold)] bg-[var(--surface)] text-[var(--ivory)] shadow-[var(--glow-gold)] transition-transform hover:scale-105"
        >
          <Phone className="h-5 w-5" aria-hidden="true" />
        </a>

        <Link
          href="/lookup"
          className="dark-surface pointer-events-auto inline-flex min-h-12 items-center gap-2 rounded-full border-2 border-[var(--gold)] bg-[var(--surface)] px-4 py-2 text-xs font-extrabold text-[var(--ivory)] shadow-[var(--glow-gold)] transition-transform hover:scale-105"
        >
          <Compass className="h-4 w-4 text-[var(--gold)]" aria-hidden="true" />
          <span>Pass Lookup</span>
        </Link>
      </aside>
    </>
  );
}
