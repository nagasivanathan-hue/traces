import Link from "next/link";
import { ArrowRight, Calendar, Compass, Megaphone, Phone, Radio, Trophy } from "lucide-react";
import { Badge, Card, Marquee } from "@/components/ui";
import { siteConfig } from "@/config/site";
import type { AnnouncementItem } from "@/data/announcements";
import type { LiveScheduleWindow } from "@/lib/live-mode";

export function LiveFestModeStrip({
  liveWindow,
  announcements,
}: {
  liveWindow: LiveScheduleWindow;
  announcements: AnnouncementItem[];
}) {
  const tickerItems =
    announcements.length > 0
      ? announcements.map((a) => `${a.title}: ${a.message}`)
      : [
          `${siteConfig.name} 2027 LIVE at ${siteConfig.venue}`,
          `Check-in desk & campus reporting open — Helpline ${siteConfig.contact.enquiryPhone.display}`,
        ];

  return (
    <section
      aria-label="Live festival command strip"
      className="relative z-20 border-b-2 border-[var(--amber)] bg-[var(--maroon)] text-[var(--cream)]"
    >
      {/* Announcements Ticker */}
      <div className="border-b border-[var(--ivory)]/15 bg-[var(--night)] px-3 py-1.5 text-xs font-semibold">
        <div className="mx-auto flex max-w-6xl items-center gap-3">
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-[var(--radius-pill)] bg-[var(--maroon-bright)] px-2.5 py-0.5 font-mono text-[11px] font-extrabold text-[var(--cream)] uppercase">
            <Radio className="h-3 w-3 motion-safe:animate-pulse" aria-hidden="true" />
            <span>LIVE NOW</span>
          </span>
          <div className="min-w-0 flex-1 overflow-hidden">
            <Marquee className="py-0">
              {tickerItems.map((item, idx) => (
                <span key={idx} className="whitespace-nowrap">
                  • {item}
                </span>
              ))}
            </Marquee>
          </div>
          <span className="hidden shrink-0 font-mono text-[11px] font-bold text-[var(--gold)] sm:inline">
            {liveWindow.festDayLabel}
          </span>
        </div>
      </div>

      {/* Happening Now + Up Next + Quick Links */}
      <div className="mx-auto max-w-6xl space-y-5 px-4 py-6 sm:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="gold">{liveWindow.festDayLabel}</Badge>
            <h2 className="font-[family-name:var(--font-display)] text-lg font-extrabold text-[var(--ivory)] sm:text-xl">
              Happening Now &amp; Up Next across TCE
            </h2>
          </div>

          <a
            href={siteConfig.contact.enquiryPhone.tel}
            className="inline-flex min-h-10 items-center gap-2 rounded-[var(--radius-pill)] border border-[var(--gold)] bg-[var(--gold)] px-4 py-1.5 text-xs font-extrabold text-[var(--night)] transition-transform hover:scale-[1.02]"
          >
            <Phone className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Helpline: {siteConfig.contact.enquiryPhone.display}</span>
          </a>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <Card className="border border-[var(--ivory)]/15 bg-[var(--surface)] p-4 text-[var(--ivory)]">
            <div className="flex items-center justify-between gap-2">
              <p className="font-mono text-xs font-extrabold tracking-widest text-[var(--gold)] uppercase">
                Happening Now ({liveWindow.happeningNow.length})
              </p>
              <Link href="/schedule" className="text-xs font-bold text-[var(--mint)] hover:underline">
                Full Schedule →
              </Link>
            </div>
            {liveWindow.happeningNow.length === 0 ? (
              <p className="mt-2 text-xs text-[var(--ivory)]/75">
                Stages are transitioning to the next session — see Up Next or the full timetable.
              </p>
            ) : (
              <ul className="mt-3 space-y-2 text-xs">
                {liveWindow.happeningNow.slice(0, 4).map((slot) => (
                  <li
                    key={slot.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-md)] bg-[var(--night)]/75 px-3 py-2"
                  >
                    <div className="min-w-0">
                      <p className="font-bold text-[var(--ivory)]">{slot.title}</p>
                      <p className="text-[11px] text-[var(--ivory)]/75">
                        {slot.venue ?? "TCE Campus"} · {slot.timeDisplay}
                      </p>
                    </div>
                    <Badge tone={slot.statusLabel === "DELAYED" ? "gold" : "teal"}>
                      {slot.statusLabel}
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card className="border border-[var(--ivory)]/15 bg-[var(--surface)] p-4 text-[var(--ivory)]">
            <div className="flex items-center justify-between gap-2">
              <p className="font-mono text-xs font-extrabold tracking-widest text-[var(--mint)] uppercase">
                Up Next ({liveWindow.upNext.length})
              </p>
              <Link href="/explore" className="text-xs font-bold text-[var(--mint)] hover:underline">
                Campus Venues →
              </Link>
            </div>
            {liveWindow.upNext.length === 0 ? (
              <p className="mt-2 text-xs text-[var(--ivory)]/75">
                All scheduled rounds for this window are underway or concluded — check Results for updates.
              </p>
            ) : (
              <ul className="mt-3 space-y-2 text-xs">
                {liveWindow.upNext.map((slot) => (
                  <li
                    key={slot.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-md)] bg-[var(--night)]/75 px-3 py-2"
                  >
                    <div className="min-w-0">
                      <p className="font-bold text-[var(--ivory)]">{slot.title}</p>
                      <p className="text-[11px] text-[var(--ivory)]/75">
                        {slot.venue ?? "TCE Campus"} · {slot.timeDisplay}
                      </p>
                    </div>
                    <Badge tone="paper">Day {slot.day}</Badge>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        {/* Quick Links Row */}
        <div className="flex flex-wrap items-center gap-2.5 text-xs font-bold">
          <Link
            href="/schedule"
            className="inline-flex min-h-9 items-center gap-1.5 rounded-[var(--radius-pill)] border border-[var(--ivory)]/25 bg-[var(--surface)] px-3.5 py-1.5 text-[var(--ivory)] hover:border-[var(--gold)]"
          >
            <Calendar className="h-3.5 w-3.5 text-[var(--gold)]" aria-hidden="true" />
            <span>Schedule</span>
          </Link>
          <Link
            href="/explore"
            className="inline-flex min-h-9 items-center gap-1.5 rounded-[var(--radius-pill)] border border-[var(--ivory)]/25 bg-[var(--surface)] px-3.5 py-1.5 text-[var(--ivory)] hover:border-[var(--gold)]"
          >
            <Compass className="h-3.5 w-3.5 text-[var(--mint)]" aria-hidden="true" />
            <span>Explore Campus Map</span>
          </Link>
          <Link
            href="/contact"
            className="inline-flex min-h-9 items-center gap-1.5 rounded-[var(--radius-pill)] border border-[var(--ivory)]/25 bg-[var(--surface)] px-3.5 py-1.5 text-[var(--ivory)] hover:border-[var(--gold)]"
          >
            <Megaphone className="h-3.5 w-3.5 text-[var(--gold)]" aria-hidden="true" />
            <span>Help Desk</span>
          </Link>
          <Link
            href="/results"
            className="inline-flex min-h-9 items-center gap-1.5 rounded-[var(--radius-pill)] border border-[var(--ivory)]/25 bg-[var(--surface)] px-3.5 py-1.5 text-[var(--ivory)] hover:border-[var(--gold)]"
          >
            <Trophy className="h-3.5 w-3.5 text-[var(--gold)]" aria-hidden="true" />
            <span>Results</span>
          </Link>
          <Link
            href="/leaderboard"
            className="inline-flex min-h-9 items-center gap-1.5 rounded-[var(--radius-pill)] border border-[var(--ivory)]/25 bg-[var(--surface)] px-3.5 py-1.5 text-[var(--ivory)] hover:border-[var(--gold)]"
          >
            <Trophy className="h-3.5 w-3.5 text-[var(--gold)]" aria-hidden="true" />
            <span>Live Leaderboard</span>
            <ArrowRight className="h-3 w-3" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}
