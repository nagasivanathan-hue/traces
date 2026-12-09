import type { EventItem } from "@/data/events";

export const SHORTLIST_STORAGE_KEY = "traces27:my-events";

export type ConflictSeverity = "none" | "buffer_warning" | "overlap_error";

export interface ScheduleConflict {
  a: EventItem;
  b: EventItem;
  severity: Exclude<ConflictSeverity, "none">;
  overlapMinutes: number;
  gapMinutes: number;
  sameVenue: boolean;
  message: string;
}

export function eventsOverlap(a: EventItem, b: EventItem): boolean {
  if (a.slug === b.slug) return false;
  if (a.day !== b.day) return false;
  if (!a.startIso || !a.endIso || !b.startIso || !b.endIso) return false;

  const aStart = new Date(a.startIso).getTime();
  const aEnd = new Date(a.endIso).getTime();
  const bStart = new Date(b.startIso).getTime();
  const bEnd = new Date(b.endIso).getTime();

  return aStart < bEnd && bStart < aEnd;
}

export function evaluateEventPairConflict(
  a: EventItem,
  b: EventItem,
  bufferMinutes: number = 15
): ScheduleConflict | null {
  if (a.slug === b.slug || a.day !== b.day) return null;
  if (!a.startIso || !a.endIso || !b.startIso || !b.endIso) return null;

  const aStart = new Date(a.startIso).getTime();
  const aEnd = new Date(a.endIso).getTime();
  const bStart = new Date(b.startIso).getTime();
  const bEnd = new Date(b.endIso).getTime();
  if (
    Number.isNaN(aStart) ||
    Number.isNaN(aEnd) ||
    Number.isNaN(bStart) ||
    Number.isNaN(bEnd)
  ) {
    return null;
  }

  const sameVenue = Boolean(a.venue && b.venue && a.venue === b.venue);

  if (aStart < bEnd && bStart < aEnd) {
    const overlapMs = Math.min(aEnd, bEnd) - Math.max(aStart, bStart);
    const overlapMinutes = Math.max(1, Math.round(overlapMs / 60000));
    return {
      a,
      b,
      severity: "overlap_error",
      overlapMinutes,
      gapMinutes: -overlapMinutes,
      sameVenue,
      message: `${a.title} and ${b.title} overlap by ${overlapMinutes} minute${overlapMinutes === 1 ? "" : "s"} on Day ${a.day}.`,
    };
  }

  const gapMs = aEnd <= bStart ? bStart - aEnd : aStart - bEnd;
  const gapMinutes = Math.round(gapMs / 60000);
  const effectiveBuffer = sameVenue ? Math.min(5, bufferMinutes) : bufferMinutes;

  if (gapMinutes >= 0 && gapMinutes < effectiveBuffer) {
    return {
      a,
      b,
      severity: "buffer_warning",
      overlapMinutes: 0,
      gapMinutes,
      sameVenue,
      message: `Tight transition (${gapMinutes} min) between ${a.title} (${a.venue ?? "TBA"}) and ${b.title} (${b.venue ?? "TBA"}) on Day ${a.day}.`,
    };
  }

  return null;
}

export function analyzeScheduleConflicts(
  selectedEvents: EventItem[],
  bufferMinutes: number = 15
): {
  overallSeverity: ConflictSeverity;
  conflicts: ScheduleConflict[];
  overlaps: ScheduleConflict[];
  warnings: ScheduleConflict[];
} {
  const conflicts: ScheduleConflict[] = [];
  for (let i = 0; i < selectedEvents.length; i++) {
    for (let j = i + 1; j < selectedEvents.length; j++) {
      const a = selectedEvents[i];
      const b = selectedEvents[j];
      if (!a || !b) continue;
      const conflict = evaluateEventPairConflict(a, b, bufferMinutes);
      if (conflict) conflicts.push(conflict);
    }
  }
  const overlaps = conflicts.filter((c) => c.severity === "overlap_error");
  const warnings = conflicts.filter((c) => c.severity === "buffer_warning");
  const overallSeverity: ConflictSeverity =
    overlaps.length > 0
      ? "overlap_error"
      : warnings.length > 0
        ? "buffer_warning"
        : "none";

  return { overallSeverity, conflicts, overlaps, warnings };
}

export function findShortlistClashes(selectedEvents: EventItem[]): Array<[EventItem, EventItem]> {
  const clashes: Array<[EventItem, EventItem]> = [];
  for (let i = 0; i < selectedEvents.length; i++) {
    for (let j = i + 1; j < selectedEvents.length; j++) {
      const a = selectedEvents[i];
      const b = selectedEvents[j];
      if (a && b && eventsOverlap(a, b)) {
        clashes.push([a, b]);
      }
    }
  }
  return clashes;
}
