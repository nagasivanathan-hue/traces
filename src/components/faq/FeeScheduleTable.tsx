import { REGISTRATION_FEE_DISPLAY } from "@/config/pricing";

/**
 * Plain-text fee summary (₹531 ONLY for all competitions).
 */
export function FeeScheduleTable() {
  return (
    <p className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-alt)] px-4 py-3 text-sm font-bold text-[var(--text)]">
      {REGISTRATION_FEE_DISPLAY} · All competitions included per participant.
    </p>
  );
}
