import { z } from "zod";

/**
 * Single source of truth for TRACES '27 registration pricing, entitlement
 * rules, ID geometry, and IST timestamp formatting (Locked Decisions L1, L2, L3).
 */

export const BASE_FEE_PAISE = 53100; // ₹531.00
export const INCLUDED_EVENTS = 4;
export const EXTRA_EVENT_FEE_PAISE = 7900; // ₹79.00
export const DEFAULT_MAX_EVENTS_PER_PARTICIPANT = 10;

export const PARTICIPANT_PUBLIC_ID_PREFIX = "TRACESTONE_27_";
export const DEFAULT_ID_DIGITS = 8;

export const pricingConfigSchema = z.object({
  baseFeePaise: z.number().int().positive(),
  includedEvents: z.number().int().positive(),
  extraEventFeePaise: z.number().int().nonnegative(),
  maxEventsPerParticipant: z.number().int().min(1).max(22),
  idDigits: z.number().int().min(6).max(12),
  pricingCutoverAt: z
    .string()
    .refine((v) => v === "" || !Number.isNaN(Date.parse(v)), {
      message: "PRICING_CUTOVER_AT must be a valid ISO timestamp when set.",
    }),
});

export type ValidatedPricingConfig = z.infer<typeof pricingConfigSchema>;

export function validatePricingConfig(
  overrides?: Partial<ValidatedPricingConfig>
): ValidatedPricingConfig {
  return pricingConfigSchema.parse({
    baseFeePaise: overrides?.baseFeePaise ?? BASE_FEE_PAISE,
    includedEvents: overrides?.includedEvents ?? INCLUDED_EVENTS,
    extraEventFeePaise: overrides?.extraEventFeePaise ?? EXTRA_EVENT_FEE_PAISE,
    maxEventsPerParticipant:
      overrides?.maxEventsPerParticipant ?? getMaxEventsPerParticipant(),
    idDigits: overrides?.idDigits ?? getConfiguredIdDigits(),
    pricingCutoverAt:
      overrides?.pricingCutoverAt ?? process.env.PRICING_CUTOVER_AT ?? "",
  });
}

export type ParticipantEntitlement = "tiered" | "all_events";
export type RegistrationSource = "web" | "legacy_import";

export interface FeeBreakdown {
  eventCount: number;
  entitlement: ParticipantEntitlement;
  baseFeePaise: number;
  includedEvents: number;
  extraEventCount: number;
  extraFeePaise: number;
  totalPaise: number;
  currency: "INR";
}

export function getMaxEventsPerParticipant(override?: number): number {
  if (typeof override === "number" && Number.isInteger(override) && override >= 1) {
    return override;
  }
  const raw = process.env.MAX_EVENTS_PER_PARTICIPANT;
  if (raw) {
    const parsed = Number.parseInt(raw, 10);
    if (Number.isInteger(parsed) && parsed >= 1 && parsed <= 22) {
      return parsed;
    }
  }
  return DEFAULT_MAX_EVENTS_PER_PARTICIPANT;
}

export function getConfiguredIdDigits(override?: number): number {
  if (typeof override === "number" && Number.isInteger(override) && override >= 6) {
    return override;
  }
  const raw = process.env.ID_DIGITS;
  if (raw) {
    const parsed = Number.parseInt(raw, 10);
    if (Number.isInteger(parsed) && parsed >= 6 && parsed <= 12) {
      return parsed;
    }
  }
  return DEFAULT_ID_DIGITS;
}

/**
 * Recomputes payable registration amount in integer paise strictly on the server.
 * Legacy grandfathered participants (entitlement = 'all_events') pay no extra fee.
 */
export function calculateRegistrationFeePaise(options: {
  eventCount: number;
  entitlement?: ParticipantEntitlement;
  maxEvents?: number;
}): FeeBreakdown {
  const { eventCount, entitlement = "tiered", maxEvents = getMaxEventsPerParticipant() } = options;

  if (!Number.isInteger(eventCount) || eventCount < 1) {
    throw new Error("At least 1 event must be selected.");
  }
  if (eventCount > maxEvents) {
    throw new Error(`Participants can register for at most ${maxEvents} events.`);
  }

  if (entitlement === "all_events") {
    return {
      eventCount,
      entitlement,
      baseFeePaise: BASE_FEE_PAISE,
      includedEvents: INCLUDED_EVENTS,
      extraEventCount: 0,
      extraFeePaise: 0,
      totalPaise: BASE_FEE_PAISE,
      currency: "INR",
    };
  }

  const extraEventCount = Math.max(0, eventCount - INCLUDED_EVENTS);
  const extraFeePaise = extraEventCount * EXTRA_EVENT_FEE_PAISE;
  const totalPaise = BASE_FEE_PAISE + extraFeePaise;

  return {
    eventCount,
    entitlement,
    baseFeePaise: BASE_FEE_PAISE,
    includedEvents: INCLUDED_EVENTS,
    extraEventCount,
    extraFeePaise,
    totalPaise,
    currency: "INR",
  };
}

export function formatInrFromPaise(paise: number): string {
  const rupees = Math.round(paise / 100);
  return `₹${rupees.toLocaleString("en-IN")}`;
}

export function buildFeeShortLine(gstInclusive = false): string {
  const base = formatInrFromPaise(BASE_FEE_PAISE);
  const extra = formatInrFromPaise(EXTRA_EVENT_FEE_PAISE);
  const suffix = gstInclusive ? " (inclusive of GST)" : "";
  return `${base} for up to ${INCLUDED_EVENTS} events. Each additional event is just ${extra}${suffix}.`;
}

export function buildFeeFaqAnswer(gstInclusive = false): string {
  const base = formatInrFromPaise(BASE_FEE_PAISE);
  const extra = formatInrFromPaise(EXTRA_EVENT_FEE_PAISE);
  const rows = buildFeeScheduleRows();
  const tableSummary = rows.map((r) => `${r.label}: ${r.totalFormatted}`).join(" · ");
  const gstNote = gstInclusive ? " (inclusive of GST)" : "";
  return `The registration fee is ${base}${gstNote}, which covers up to ${INCLUDED_EVENTS} events. Each additional event beyond four costs ${extra}. Tiered schedule — ${tableSummary}. Pay once, online, before 15 January 2027.`;
}

export interface FeeScheduleRow {
  count: number;
  label: string;
  totalPaise: number;
  totalFormatted: string;
}

export function buildFeeScheduleRows(): FeeScheduleRow[] {
  const counts = [4, 5, 6, 7, 8] as const;
  return counts.map((count) => {
    const breakdown = calculateRegistrationFeePaise({ eventCount: count, maxEvents: 10 });
    return {
      count,
      label: count === 4 ? "4 events or fewer" : `${count} events`,
      totalPaise: breakdown.totalPaise,
      totalFormatted: formatInrFromPaise(breakdown.totalPaise),
    };
  });
}

export function isAfterPricingCutover(now: Date = new Date(), cutoverIso?: string): boolean {
  const iso = cutoverIso ?? process.env.PRICING_CUTOVER_AT;
  if (!iso) return false;
  const ms = new Date(iso).getTime();
  if (Number.isNaN(ms)) return false;
  return now.getTime() >= ms;
}

/** Formats any Date or ISO timestamp in Asia/Kolkata (IST). */
export function formatIstTimestamp(input: Date | string): string {
  const date = typeof input === "string" ? new Date(input) : input;
  if (Number.isNaN(date.getTime())) return "TBA";
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  }).format(date) + " IST";
}
