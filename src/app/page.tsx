import Link from "next/link";
import { Calendar, MapPin, Sparkles } from "lucide-react";
import { BrushStroke, FolkBorder, TracesWordmark } from "@/components/graphics";
import { Badge, Countdown, Ribbon, Ticket } from "@/components/ui";
import { siteConfig } from "@/config/site";
import { getFeatureFlags } from "@/lib/flags";

export default function HomePage() {
  const flags = getFeatureFlags();

  return (
    <main className="relative min-h-screen overflow-hidden bg-[var(--ivory)]">
      <div className="pointer-events-none fixed inset-y-0 left-0 z-[var(--z-base)]">
        <FolkBorder side="left" />
      </div>
      <div className="pointer-events-none fixed inset-y-0 right-0 z-[var(--z-base)]">
        <FolkBorder side="right" />
      </div>

      <section className="relative z-10 mx-auto flex max-w-5xl flex-col items-center px-8 py-16 text-center sm:px-14 sm:py-24">
        <Badge tone="ink">{siteConfig.presentedBy} Presents</Badge>

        <div className="mt-6 w-full max-w-3xl">
          <TracesWordmark />
        </div>

        <BrushStroke className="mt-3">
          <p className="font-[family-name:var(--font-script)] text-2xl text-[var(--ink)] sm:text-3xl">
            {siteConfig.tagline}
          </p>
        </BrushStroke>

        <h1 className="text-display-lg mt-6 text-[var(--ink)]">
          {siteConfig.descriptor}
        </h1>
        <p className="mt-2 text-xs font-bold tracking-[0.25em] text-[var(--muted)] uppercase sm:text-sm">
          {siteConfig.subtitle}
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-4 sm:gap-6">
          <div className="inline-flex items-center gap-2 rounded-[var(--radius-md)] border border-[var(--ink)]/12 bg-[var(--paper)] px-4 py-2.5 text-sm font-bold text-[var(--ink)]">
            <Calendar className="h-4 w-4 text-[var(--magenta-deep)]" aria-hidden="true" />
            <span>{siteConfig.dates.display}</span>
          </div>
          <div className="inline-flex items-center gap-2 rounded-[var(--radius-md)] border border-[var(--ink)]/12 bg-[var(--paper)] px-4 py-2.5 text-sm font-bold text-[var(--ink)]">
            <MapPin className="h-4 w-4 text-[var(--magenta-deep)]" aria-hidden="true" />
            <span>{siteConfig.venue}</span>
          </div>
          <Ticket>
            <span className="font-[family-name:var(--font-display)] text-base font-extrabold">
              {siteConfig.prizePool} PRIZE POOL
            </span>
          </Ticket>
        </div>

        <div className="mt-8">
          <Countdown targetIso={siteConfig.dates.startIso} />
        </div>

        <div className="mt-8">
          <Ribbon>
            <span>Registration Deadline:</span>
            <span className="text-[var(--crimson-deep)]">
              {siteConfig.registrationDeadline.display}
            </span>
          </Ribbon>
        </div>

        {flags.designSystem ? (
          <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
            <Link
              href="/dev/design-system"
              className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius-pill)] bg-[var(--blue)] px-6 py-3 text-sm font-semibold text-[var(--ivory)] shadow-[var(--shadow-2)] hover:opacity-95"
            >
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              <span>Open Living Style Guide (Phase 0)</span>
            </Link>
          </div>
        ) : null}
      </section>
    </main>
  );
}
