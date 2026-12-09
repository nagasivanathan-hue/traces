import type { ScheduleSlot } from "@/data/schedule";

export interface LiveScheduleSlot extends ScheduleSlot {
  statusLabel: "LIVE NOW" | "UP NEXT" | "DELAYED";
}

export interface LiveScheduleWindow {
  happeningNow: LiveScheduleSlot[];
  upNext: LiveScheduleSlot[];
  festDayLabel: "Day 1 · 23 Jan 2027" | "Day 2 · 24 Jan 2027" | "Live Festival Preview";
}

/**
 * Computes active ("Happening Now") and upcoming ("Up Next") slots strictly
 * from ISO+05:30 start/end bounds without mutating static display copy.
 */
export function computeLiveScheduleWindows(
  slots: ScheduleSlot[],
  now: Date = new Date(),
  upNextLimit = 4
): LiveScheduleWindow {
  const nowMs = now.getTime();
  const happeningNow: LiveScheduleSlot[] = [];
  const upNext: LiveScheduleSlot[] = [];

  const sorted = [...slots].sort(
    (a, b) => Date.parse(a.startIso) - Date.parse(b.startIso)
  );

  for (const slot of sorted) {
    if (slot.statusOverride === "cancelled") continue;
    const startMs = Date.parse(slot.startIso);
    const endMs = Date.parse(slot.endIso);
    if (Number.isNaN(startMs) || Number.isNaN(endMs)) continue;

    if (startMs <= nowMs && nowMs < endMs) {
      happeningNow.push({
        ...slot,
        statusLabel: slot.statusOverride === "delayed" ? "DELAYED" : "LIVE NOW",
      });
    } else if (startMs > nowMs && upNext.length < upNextLimit) {
      upNext.push({
        ...slot,
        statusLabel: slot.statusOverride === "delayed" ? "DELAYED" : "UP NEXT",
      });
    }
  }

  const day2StartMs = Date.parse("2027-01-24T00:00:00+05:30");
  const day1StartMs = Date.parse("2027-01-23T00:00:00+05:30");
  const festDayLabel =
    nowMs >= day2StartMs
      ? "Day 2 · 24 Jan 2027"
      : nowMs >= day1StartMs
        ? "Day 1 · 23 Jan 2027"
        : "Live Festival Preview";

  return { happeningNow, upNext, festDayLabel };
}
