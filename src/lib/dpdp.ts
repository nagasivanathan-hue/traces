import { formatIstTimestamp } from "@/config/pricing";
import { siteConfig } from "@/config/site";

export const DEFAULT_DATA_RETENTION_DAYS = 90;

/**
 * Computes the UTC Date after which participant PII is eligible for scheduled
 * DPDP Act 2023 post-festival retention purge (`festEndIso + retentionDays`).
 */
export function computeRetentionCutoff(
  retentionDays: number = DEFAULT_DATA_RETENTION_DAYS,
  festEndIso: string = siteConfig.dates.endIso
): Date {
  const days = Number.isInteger(retentionDays) && retentionDays >= 1 ? retentionDays : DEFAULT_DATA_RETENTION_DAYS;
  const endMs = Date.parse(festEndIso);
  return new Date(endMs + days * 24 * 60 * 60 * 1000);
}

export function isRetentionWindowExpired(
  now: Date = new Date(),
  retentionDays: number = DEFAULT_DATA_RETENTION_DAYS,
  festEndIso: string = siteConfig.dates.endIso
): boolean {
  return now.getTime() >= computeRetentionCutoff(retentionDays, festEndIso).getTime();
}

export function formatRetentionCutoffIst(
  retentionDays: number = DEFAULT_DATA_RETENTION_DAYS,
  festEndIso: string = siteConfig.dates.endIso
): string {
  return formatIstTimestamp(computeRetentionCutoff(retentionDays, festEndIso));
}
