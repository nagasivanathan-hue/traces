"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { AlertTriangle, CheckCircle2, FileDown, Printer } from "lucide-react";
import { Badge, Chip, Input, Tabs, Timeline, type TimelineEntry, useToast } from "@/components/ui";
import { siteConfig } from "@/config/site";
import { DESIGN_PALETTE, parseHex } from "@/lib/contrast";
import { eventsData } from "@/data/events";
import { computeSlotStatus, type ScheduleSlot, type SlotStatus } from "@/data/schedule";
import { analyzeScheduleConflicts } from "@/lib/shortlist";
import { useShortlist } from "@/lib/useShortlist";

export interface ScheduleClientProps {
  slots: ScheduleSlot[];
  registeredEventSlugs?: string[];
  defaultPersonalOnly?: boolean;
  participantCode?: string;
}

function statusBadge(status: SlotStatus) {
  switch (status) {
    case "live":
      return <Badge tone="magenta">Live Now</Badge>;
    case "completed":
      return <Badge tone="paper">Completed</Badge>;
    case "delayed":
      return <Badge tone="crimson">Delayed</Badge>;
    case "cancelled":
      return <Badge tone="crimson">Cancelled</Badge>;
    case "upcoming":
    default:
      return <Badge tone="teal">Upcoming</Badge>;
  }
}

export function ScheduleClient({
  slots,
  registeredEventSlugs = [],
  defaultPersonalOnly = false,
  participantCode,
}: ScheduleClientProps) {
  const { pushToast } = useToast();
  const [query, setQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [venueFilter, setVenueFilter] = useState<string>("all");
  const [onlyShortlist, setOnlyShortlist] = useState(false);
  const [onlyRegistered, setOnlyRegistered] = useState(defaultPersonalOnly);
  const [exportingPdf, setExportingPdf] = useState(false);
  const { savedSlugs } = useShortlist();

  const venues = useMemo(
    () =>
      Array.from(
        new Set(slots.map((slot) => slot.venue).filter((venue): venue is string => Boolean(venue)))
      ).sort((a, b) => a.localeCompare(b)),
    [slots]
  );

  const personalEventsForConflict = useMemo(() => {
    const activeSlugs =
      onlyRegistered && registeredEventSlugs.length > 0
        ? registeredEventSlugs
        : registeredEventSlugs.length > 0
          ? registeredEventSlugs
          : savedSlugs;
    return eventsData.filter((ev) => activeSlugs.includes(ev.slug));
  }, [onlyRegistered, registeredEventSlugs, savedSlugs]);

  const conflictReport = useMemo(
    () => analyzeScheduleConflicts(personalEventsForConflict, 15),
    [personalEventsForConflict]
  );

  const filteredSlots = useMemo(() => {
    const q = query.trim().toLowerCase();
    return slots.filter((slot) => {
      if (categoryFilter !== "all" && slot.categorySlug !== categoryFilter) return false;
      if (venueFilter !== "all" && slot.venue !== venueFilter) return false;
      if (
        onlyRegistered &&
        (!slot.eventSlug || !registeredEventSlugs.includes(slot.eventSlug))
      ) {
        return false;
      }
      if (onlyShortlist && (!slot.eventSlug || !savedSlugs.includes(slot.eventSlug))) {
        return false;
      }
      if (q) {
        const hay = `${slot.title} ${slot.club ?? ""} ${slot.venue ?? ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [
    slots,
    query,
    categoryFilter,
    venueFilter,
    onlyRegistered,
    registeredEventSlugs,
    onlyShortlist,
    savedSlugs,
  ]);

  const handleDownloadPdf = async () => {
    setExportingPdf(true);
    try {
      const { PDFDocument, StandardFonts, rgb } = await import("pdf-lib");
      const toPdfRgb = (hex: string) => {
        const c = parseHex(hex);
        return rgb(c.r / 255, c.g / 255, c.b / 255);
      };
      const pdfInk = toPdfRgb(DESIGN_PALETTE.ink);
      const pdfMuted = toPdfRgb(DESIGN_PALETTE.muted);
      const pdfBlue = toPdfRgb(DESIGN_PALETTE.blue);

      const pdfDoc = await PDFDocument.create();
      const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
      const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);

      let page = pdfDoc.addPage([595, 842]);
      let y = 795;

      page.drawText(`${siteConfig.name} 2027 — Personal Festival Schedule`, {
        x: 42,
        y,
        size: 16,
        font: fontBold,
        color: pdfInk,
      });
      y -= 20;
      const sub = `${siteConfig.dates.display} · ${siteConfig.venue}${
        participantCode ? ` · Participant: ${participantCode}` : ""
      }`;
      page.drawText(sub, {
        x: 42,
        y,
        size: 10,
        font: fontRegular,
        color: pdfMuted,
      });
      y -= 28;

      for (const day of [1, 2] as const) {
        const daySlots = filteredSlots
          .filter((s) => s.day === day)
          .sort((a, b) => new Date(a.startIso).getTime() - new Date(b.startIso).getTime());

        if (y < 90) {
          page = pdfDoc.addPage([595, 842]);
          y = 795;
        }
        page.drawText(
          day === 1 ? "Day 1 — Saturday, 23 January 2027" : "Day 2 — Sunday, 24 January 2027",
          {
            x: 42,
            y,
            size: 12,
            font: fontBold,
            color: pdfBlue,
          }
        );
        y -= 18;

        if (daySlots.length === 0) {
          page.drawText("No events matched for this day.", {
            x: 48,
            y,
            size: 10,
            font: fontRegular,
            color: pdfMuted,
          });
          y -= 20;
        } else {
          for (const slot of daySlots) {
            if (y < 60) {
              page = pdfDoc.addPage([595, 842]);
              y = 795;
            }
            const cleanLine = `${slot.timeDisplay} — ${slot.title} (${slot.venue ?? "TCE Campus"})`
              .replace(/[^\x20-\x7E]/g, "");
            page.drawText(cleanLine.slice(0, 88), {
              x: 48,
              y,
              size: 10,
              font: fontRegular,
              color: pdfInk,
            });
            y -= 16;
          }
          y -= 10;
        }
      }

      const pdfBytes = await pdfDoc.save();
      const blob = new Blob([new Uint8Array(pdfBytes)], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${participantCode ? `${participantCode}-` : "traces-2027-"}schedule.pdf`;
      a.click();
      URL.revokeObjectURL(url);
      pushToast("Schedule PDF downloaded.", "success");
    } catch {
      pushToast("Unable to generate PDF schedule.", "error");
    } finally {
      setExportingPdf(false);
    }
  };

  const toTimelineItems = (day: 1 | 2): TimelineEntry[] => {
    return filteredSlots
      .filter((slot) => slot.day === day)
      .sort((a, b) => new Date(a.startIso).getTime() - new Date(b.startIso).getTime())
      .map((slot) => {
        const cat = siteConfig.categories.find((c) => c.slug === slot.categorySlug);
        const slotStatus = computeSlotStatus(slot);
        const subtitleParts = [slot.club ? `${slot.club} Club` : null, slot.venue ?? null].filter(
          Boolean
        );
        return {
          id: slot.id,
          time: slot.timeDisplay,
          title: slot.title,
          subtitle: subtitleParts.join(" · ") || undefined,
          accent: slot.highlight ? "var(--gold)" : (cat?.cssVar ?? "var(--magenta)"),
          badge: (
            <div className="flex flex-wrap items-center gap-1.5">
              {statusBadge(slotStatus)}
              {slot.highlight ? (
                <Badge tone="gold">Highlight</Badge>
              ) : cat ? (
                <Link href={`/events/${cat.slug}`}>
                  <Badge tone="ink">{cat.shortName}</Badge>
                </Link>
              ) : null}
            </div>
          ),
        };
      });
  };

  const day1Items = toTimelineItems(1);
  const day2Items = toTimelineItems(2);

  return (
    <div className="space-y-6">
      {personalEventsForConflict.length >= 2 ? (
        <div
          role={conflictReport.overallSeverity === "overlap_error" ? "alert" : "status"}
          className={
            conflictReport.overallSeverity === "overlap_error"
              ? "rounded-[var(--radius-md)] border border-[var(--crimson)] bg-[var(--crimson-tint)] p-4 text-sm text-[var(--text)]"
              : conflictReport.overallSeverity === "buffer_warning"
                ? "rounded-[var(--radius-md)] border border-[var(--gold)] bg-[var(--gold-tint)] p-4 text-sm text-[var(--text)]"
                : "rounded-[var(--radius-md)] border border-[var(--teal-deep)]/40 bg-[var(--teal-tint)] p-3 text-xs font-semibold text-[var(--text)]"
          }
        >
          {conflictReport.overallSeverity === "none" ? (
            <p className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-[var(--aqua)]" aria-hidden="true" />
              <span>No schedule conflicts detected in your personal timetable.</span>
            </p>
          ) : (
            <div>
              <p className="flex items-center gap-2 font-bold text-[var(--text)]">
                <AlertTriangle
                  className={
                    conflictReport.overallSeverity === "overlap_error"
                      ? "h-4 w-4 shrink-0 text-[var(--red)]"
                      : "h-4 w-4 shrink-0 text-[var(--orange)]"
                  }
                  aria-hidden="true"
                />
                <span>
                  {conflictReport.overallSeverity === "overlap_error"
                    ? "Personal Schedule Conflict Detected"
                    : "Short Transition Buffer Notice (< 15 min)"}
                </span>
              </p>
              <ul className="mt-1 list-disc pl-5 text-xs">
                {conflictReport.conflicts.map((c) => (
                  <li key={`${c.a.slug}-${c.b.slug}`}>{c.message}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      ) : null}

      <div className="no-print space-y-4 rounded-[var(--radius-lg)] border border-[var(--border-strong)]/12 bg-[var(--bg-alt)]/70 p-4 sm:p-5">
        <div className="grid gap-4 md:grid-cols-12 md:items-end">
          <div className="md:col-span-4">
            <Input
              label="Search schedule"
              placeholder="Search competition, club, or venue…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <div className="md:col-span-4">
            <label className="block">
              <span className="mb-1.5 block text-xs font-bold tracking-wider text-[var(--text-muted)] uppercase">
                Filter by venue
              </span>
              <select
                aria-label="Filter schedule by venue"
                value={venueFilter}
                onChange={(e) => setVenueFilter(e.target.value)}
                className="min-h-11 w-full rounded-[var(--radius-md)] border border-[var(--border-strong)]/20 bg-[var(--bg)] px-3 py-2 text-sm font-medium text-[var(--text)]"
              >
                <option value="all">All Campus Venues</option>
                {venues.map((venue) => (
                  <option key={venue} value={venue}>
                    {venue}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="flex flex-wrap gap-2 md:col-span-4 md:justify-end">
            <button
              type="button"
              disabled={exportingPdf}
              onClick={handleDownloadPdf}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-[var(--radius-pill)] bg-[var(--blue)] px-4 py-2 text-sm font-semibold text-white hover:opacity-95 disabled:opacity-50"
            >
              <FileDown className="h-4 w-4" aria-hidden="true" />
              <span>{exportingPdf ? "Generating…" : "Download PDF"}</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-[var(--radius-pill)] border-2 border-[var(--border-strong)] bg-[var(--bg)] px-4 py-2 text-sm font-semibold text-[var(--text)] hover:bg-[var(--blue)] hover:text-white"
            >
              <Printer className="h-4 w-4" aria-hidden="true" />
              <span>Print</span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 border-t border-[var(--border-strong)]/10 pt-3">
          {registeredEventSlugs.length > 0 ? (
            <Chip
              selected={onlyRegistered}
              tone="accent"
              onClick={() => setOnlyRegistered((v) => !v)}
            >
              My Registered ({registeredEventSlugs.length})
            </Chip>
          ) : null}
          <Chip selected={categoryFilter === "all"} onClick={() => setCategoryFilter("all")}>
            All Categories
          </Chip>
          {siteConfig.categories.map((cat) => (
            <Chip
              key={cat.id}
              selected={categoryFilter === cat.slug}
              onClick={() => setCategoryFilter(cat.slug)}
            >
              {cat.shortName}
            </Chip>
          ))}
          <Chip selected={onlyShortlist} tone="accent" onClick={() => setOnlyShortlist((v) => !v)}>
            My Events ({savedSlugs.length})
          </Chip>
        </div>
      </div>

      <Tabs
        ariaLabel="Festival Days"
        items={[
          {
            id: "day-1",
            label: "Day 1 · 23 Jan 2027",
            content: (
              <Timeline
                items={day1Items}
                emptyTitle={
                  onlyRegistered || onlyShortlist
                    ? "No personal events on Day 1"
                    : "No matching Day 1 slots"
                }
                emptyDescription={
                  onlyRegistered || onlyShortlist
                    ? "Save or register for Day 1 competitions to populate your personal timetable."
                    : "Try clearing the venue or search filter to see all Day 1 slots."
                }
              />
            ),
          },
          {
            id: "day-2",
            label: "Day 2 · 24 Jan 2027",
            content: (
              <Timeline
                items={day2Items}
                emptyTitle={
                  onlyRegistered || onlyShortlist
                    ? "No personal events on Day 2"
                    : "No matching Day 2 slots"
                }
                emptyDescription={
                  onlyRegistered || onlyShortlist
                    ? "Save or register for Day 2 competitions to populate your personal timetable."
                    : "Try clearing the venue or search filter to see all Day 2 slots."
                }
              />
            ),
          },
        ]}
      />
    </div>
  );
}
