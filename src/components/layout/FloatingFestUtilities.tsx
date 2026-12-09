"use client";

import Link from "next/link";
import { Compass, Phone } from "lucide-react";
import { siteConfig } from "@/config/site";

export function FloatingFestUtilities() {
  return (
    <aside
      aria-label="Quick helpline and pass lookup"
      className="no-print pointer-events-none fixed inset-x-0 bottom-4 z-[var(--z-sticky)] flex items-end justify-between px-4 sm:px-6"
    >
      <a
        href={siteConfig.contact.enquiryPhone.tel}
        aria-label={`Call official TRACES helpline ${siteConfig.contact.enquiryPhone.display}`}
        className="dark-surface pointer-events-auto inline-flex h-12 w-12 items-center justify-center rounded-full border-2 border-[var(--gold)] bg-[var(--ink)] text-[var(--ivory)] shadow-[var(--shadow-2)] transition-transform hover:scale-105"
      >
        <Phone className="h-5 w-5" aria-hidden="true" />
      </a>

      <Link
        href="/lookup"
        className="dark-surface pointer-events-auto inline-flex min-h-12 items-center gap-2 rounded-full border-2 border-[var(--gold)] bg-[var(--ink)] px-4 py-2 text-xs font-extrabold text-[var(--ivory)] shadow-[var(--shadow-2)] transition-transform hover:scale-105"
      >
        <Compass className="h-4 w-4 text-[var(--gold)]" aria-hidden="true" />
        <span className="sr-only sm:not-sr-only">Pass Lookup</span>
      </Link>
    </aside>
  );
}
