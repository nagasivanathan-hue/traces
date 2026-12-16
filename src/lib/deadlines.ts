import { formatIstTimestamp } from "@/config/pricing";
import { resolveRegistrationDeadlineIso } from "@/config/site";
import type { EventItem } from "@/data/events";

export type IndividualCloseMode = "global_deadline" | "event_start_minus_offset";
export type ParticipationModeChoice = "individual" | "group";

export const GROUP_EVENT_CLOSE_OFFSET_MINUTES = 15;
export const INDIVIDUAL_EVENT_CLOSE_OFFSET_MINUTES = 15;

export function getIndividualCloseMode(): IndividualCloseMode {
  const raw = process.env.INDIVIDUAL_CLOSE_MODE?.trim();
  if (raw === "event_start_minus_offset") {
    return "event_start_minus_offset";
  }
  return "global_deadline";
}

export function resolveParticipationMode(
  event: Pick<EventItem, "mode">,
  chosenMode?: ParticipationModeChoice
): ParticipationModeChoice {
  if (event.mode === "team") return "group";
  if (event.mode === "solo") return "individual";
  return chosenMode === "group" ? "group" : "individual";
}

export function getEventCloseTimestamp(
  event: Pick<EventItem, "mode" | "startIso" | "registrationClosesAt">,
  options?: {
    chosenMode?: ParticipationModeChoice;
    individualCloseMode?: IndividualCloseMode;
    globalDeadlineIso?: string;
  }
): Date | null {
  if (event.registrationClosesAt) {
    const overrideMs = Date.parse(event.registrationClosesAt);
    if (!Number.isNaN(overrideMs)) {
      return new Date(overrideMs);
    }
  }

  const effectiveMode = resolveParticipationMode(event, options?.chosenMode);
  const startMs = event.startIso ? Date.parse(event.startIso) : Number.NaN;

  if (effectiveMode === "group") {
    if (Number.isFinite(startMs)) {
      return new Date(startMs - GROUP_EVENT_CLOSE_OFFSET_MINUTES * 60_000);
    }
    const globalMs = Date.parse(options?.globalDeadlineIso ?? resolveRegistrationDeadlineIso());
    return Number.isFinite(globalMs) ? new Date(globalMs) : null;
  }

  const indRule = options?.individualCloseMode ?? getIndividualCloseMode();
  if (indRule === "event_start_minus_offset" && Number.isFinite(startMs)) {
    return new Date(startMs - INDIVIDUAL_EVENT_CLOSE_OFFSET_MINUTES * 60_000);
  }

  const globalMs = Date.parse(options?.globalDeadlineIso ?? resolveRegistrationDeadlineIso());
  return Number.isFinite(globalMs) ? new Date(globalMs) : null;
}

export interface EventAvailabilityStatus {
  open: boolean;
  closesAt: Date | null;
  closesAtIso: string | null;
  closesAtIst: string;
  reason?: string;
}

/**
 * Evaluates event registration availability strictly using the provided `now` (server clock).
 * Closed when `now >= closesAt` (so at exactly start - 15:00, group events are closed).
 */
export function evaluateEventRegistrationAvailability(
  event: Pick<EventItem, "title" | "mode" | "startIso" | "registrationClosesAt"> & {
    registrationOpen?: boolean;
  },
  options?: {
    chosenMode?: ParticipationModeChoice;
    now?: Date;
    individualCloseMode?: IndividualCloseMode;
    globalDeadlineIso?: string;
  }
): EventAvailabilityStatus {
  const now = options?.now ?? new Date();
  const closesAt = getEventCloseTimestamp(event, options);
  const closesAtIso = closesAt ? closesAt.toISOString() : null;
  const closesAtIst = closesAt ? formatIstTimestamp(closesAt) : "TBA";

  const envOverride = process.env.REGISTRATION_DEADLINE_OVERRIDE;
  if (envOverride === "closed") {
    return {
      open: false,
      closesAt,
      closesAtIso,
      closesAtIst,
      reason: `Registrations are closed for ${event.title}.`,
    };
  }

  if (event.registrationOpen === false) {
    return {
      open: false,
      closesAt,
      closesAtIso,
      closesAtIst,
      reason: `Registration is currently closed for ${event.title}.`,
    };
  }

  if (envOverride !== "open" && closesAt && now.getTime() >= closesAt.getTime()) {
    return {
      open: false,
      closesAt,
      closesAtIso,
      closesAtIst,
      reason: `Registration closed for ${event.title} at ${closesAtIst}.`,
    };
  }

  return {
    open: true,
    closesAt,
    closesAtIso,
    closesAtIst,
  };
}

export function formatRemainingUntilClose(closesAt: Date | string | null, now = new Date()): string {
  if (!closesAt) return "TBA";
  const targetMs = typeof closesAt === "string" ? Date.parse(closesAt) : closesAt.getTime();
  if (!Number.isFinite(targetMs)) return "TBA";
  const diffMs = targetMs - now.getTime();
  if (diffMs <= 0) return "Closed";

  const totalMinutes = Math.floor(diffMs / 60_000);
  const days = Math.floor(totalMinutes / (60 * 24));
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
  const minutes = totalMinutes % 60;

  if (days > 0) return `${days}d ${hours}h left`;
  if (hours > 0) return `${hours}h ${minutes}m left`;
  const seconds = Math.max(1, Math.floor((diffMs % 60_000) / 1000));
  return totalMinutes > 0 ? `${totalMinutes}m ${seconds}s left` : `${seconds}s left`;
}
