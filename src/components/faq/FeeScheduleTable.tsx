import { MAX_EVENTS_PER_PARTICIPANT, REGISTRATION_FEE_DISPLAY } from "@/config/pricing";

/**
 * Plain-text fee summary (replaces legacy 5–8 event tier table per Decision D1).
 */
export function FeeScheduleTable() {
  return (
    <p className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-alt)] px-4 py-3 text-sm font-bold text-[var(--text)]">
      {REGISTRATION_FEE_DISPLAY} · Maximum {MAX_EVENTS_PER_PARTICIPANT} competitions per participant.
    </p>
  );
}
