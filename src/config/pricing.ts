import { z } from "zod";

/**
 * Single source of truth for TRACES’27 registration pricing, entitlement
 * rules, ID geometry, and IST timestamp formatting.
 */

export const REGISTRATION_FEE = 531; // ₹531 ONLY
export const BASE_FEE_PAISE = REGISTRATION_FEE * 100; // 53100 paise
export const INCLUDED_EVENTS = 4;
export const MAX_EVENTS_PER_PARTICIPANT = 4;
export const DEFAULT_MAX_EVENTS_PER_PARTICIPANT = 4;
export const REGISTRATION_FEE_DISPLAY = `₹${REGISTRATION_FEE} ONLY`;

export const PARTICIPANT_PUBLIC_ID_PREFIX = "TRACESTONE_27_";
export const DEFAULT_ID_DIGITS = 8;

export const pricingConfigSchema = z.object({
  baseFeePaise: z.number().int().positive(),
  includedEvents: z.number().int().positive(),
  maxEventsPerParticipant: z.number().int().min(1).max(4),
  idDigits: z.number().int().min(4).max(12),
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
    baseFeePaise: overrides?.baseFeePaise ?? getConfiguredRegistrationFeePaise(),
    includedEvents: overrides?.includedEvents ?? INCLUDED_EVENTS,
    maxEventsPerParticipant:
      overrides?.maxEventsPerParticipant ?? getMaxEventsPerParticipant(),
    idDigits: overrides?.idDigits ?? getConfiguredIdDigits(),
    pricingCutoverAt:
      overrides?.pricingCutoverAt ?? process.env.PRICING_CUTOVER_AT ?? "",
  });
}

export type ParticipantEntitlement = "flat" | "tiered" | "all_events";
export type RegistrationSource = "web" | "legacy_import";

export interface FeeBreakdown {
  eventCount: number;
  entitlement: ParticipantEntitlement;
  baseFeePaise: number;
  includedEvents: number;
  totalPaise: number;
  currency: "INR";
}

export function getConfiguredRegistrationFeeInr(): number {
  const raw = process.env.REGISTRATION_FEE;
  if (raw) {
    const parsed = Number.parseInt(raw, 10);
    if (Number.isInteger(parsed) && parsed > 0) {
      return parsed;
    }
  }
  return REGISTRATION_FEE;
}

export function getConfiguredRegistrationFeePaise(): number {
  return getConfiguredRegistrationFeeInr() * 100;
}

export function getMaxEventsPerParticipant(override?: number): number {
  if (typeof override === "number" && Number.isInteger(override) && override >= 1) {
    return Math.min(override, MAX_EVENTS_PER_PARTICIPANT);
  }
  const raw = process.env.MAX_EVENTS_PER_PARTICIPANT;
  if (raw) {
    const parsed = Number.parseInt(raw, 10);
    if (Number.isInteger(parsed) && parsed >= 1) {
      return Math.min(parsed, MAX_EVENTS_PER_PARTICIPANT);
    }
  }
  return MAX_EVENTS_PER_PARTICIPANT;
}

export function getConfiguredIdDigits(override?: number): number {
  if (typeof override === "number" && Number.isInteger(override) && override >= 4) {
    return override;
  }
  const raw = process.env.ID_DIGITS;
  if (raw) {
    const parsed = Number.parseInt(raw, 10);
    if (Number.isInteger(parsed) && parsed >= 4 && parsed <= 12) {
      return parsed;
    }
  }
  return DEFAULT_ID_DIGITS;
}

/**
 * Recomputes payable registration amount in integer paise strictly on the server.
 * Flat ₹531 ONLY for up to 4 events.
 */
export function calculateRegistrationFeePaise(options: {
  eventCount: number;
  entitlement?: ParticipantEntitlement;
  maxEvents?: number;
}): FeeBreakdown {
  const { eventCount, entitlement = "flat", maxEvents = getMaxEventsPerParticipant() } = options;

  if (!Number.isInteger(eventCount) || eventCount < 1) {
    throw new Error("At least 1 event must be selected.");
  }
  if (entitlement !== "all_events" && eventCount > maxEvents) {
    throw new Error(`Participants can register for at most ${maxEvents} events.`);
  }

  const feePaise = getConfiguredRegistrationFeePaise();
  return {
    eventCount,
    entitlement,
    baseFeePaise: feePaise,
    includedEvents: INCLUDED_EVENTS,
    totalPaise: feePaise,
    currency: "INR",
  };
}

export function formatInrFromPaise(paise: number): string {
  const rupees = Math.round(paise / 100);
  return `₹${rupees.toLocaleString("en-IN")}`;
}

export function buildFeeShortLine(gstInclusive = false): string {
  const fee = formatInrFromPaise(getConfiguredRegistrationFeePaise());
  const suffix = gstInclusive ? " (inclusive of GST)" : "";
  return `${fee} ONLY${suffix} · Maximum ${MAX_EVENTS_PER_PARTICIPANT} events per participant.`;
}

export function buildFeeFaqAnswer(gstInclusive = false): string {
  const fee = formatInrFromPaise(getConfiguredRegistrationFeePaise());
  const gstNote = gstInclusive ? " (inclusive of GST)" : "";
  return `Registration is a flat ${fee} ONLY${gstNote}, covering up to ${MAX_EVENTS_PER_PARTICIPANT} competitions per participant. Pay once online before the published deadline.`;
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
  return (
    new Intl.DateTimeFormat("en-IN", {
      timeZone: "Asia/Kolkata",
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    }).format(date) + " IST"
  );
}
