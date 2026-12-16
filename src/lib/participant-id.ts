import crypto from "node:crypto";
import { eq, or, sql } from "drizzle-orm";
import type { NeonHttpDatabase } from "drizzle-orm/neon-http";
import { DEFAULT_ID_DIGITS, PARTICIPANT_PUBLIC_ID_PREFIX } from "@/config/pricing";
import * as schema from "@/db/schema";

export const PARTICIPANT_ID_PREFIX = "TRACES27";
export const PARTICIPANT_ID_REGEX = /^TRACES27-\d{5,}$/;
export const TR27_ID_REGEX = /^TR27-[1-9]\d{5}$/;
export const REGISTRATION_ID_REGEX = /^T[BGU][0-9]{4}$/;
export const PREFIX_CAPACITY = 9000;
export const CAPACITY_ALERT_RATIO = 0.8;

export type RegistrationGender = "male" | "female" | "prefer_not_to_say";
export type RegistrationIdPrefix = "TB" | "TG" | "TU";

export function resolvePrefix(gender: RegistrationGender): RegistrationIdPrefix {
  if (gender === "male") return "TB";
  if (gender === "female") return "TG";
  return "TU";
}

export function isValidRegistrationId(raw: string): boolean {
  return REGISTRATION_ID_REGEX.test(normalizeParticipantCode(raw));
}

export function isValidTracesId(raw: string): boolean {
  return TR27_ID_REGEX.test(normalizeParticipantCode(raw));
}

export function formatParticipantCode(sequenceNumber: number): string {
  if (!Number.isInteger(sequenceNumber) || sequenceNumber < 1) {
    throw new Error("Participant sequence number must be a positive integer.");
  }
  return `${PARTICIPANT_ID_PREFIX}-${String(sequenceNumber).padStart(5, "0")}`;
}

export function normalizeParticipantCode(raw: string): string {
  return raw.trim().toUpperCase();
}

export function isValidParticipantCode(raw: string): boolean {
  return PARTICIPANT_ID_REGEX.test(normalizeParticipantCode(raw));
}

export function buildPublicIdRegex(digits = DEFAULT_ID_DIGITS): RegExp {
  const safeDigits = Math.max(6, Math.min(12, Math.floor(digits)));
  return new RegExp(`^${PARTICIPANT_PUBLIC_ID_PREFIX}\\d{${safeDigits}}$`);
}

export function isValidPublicId(raw: string, digits = DEFAULT_ID_DIGITS): boolean {
  return buildPublicIdRegex(digits).test(normalizeParticipantCode(raw));
}

/**
 * Generates a new Registration ID: prefix (TB | TG | TU) + 4 random digits (1000–9999).
 * Strictly uses Node `crypto.randomInt` (CSPRNG), never sequential.
 */
export function generateRegistrationId(gender: RegistrationGender): string {
  const prefix = resolvePrefix(gender);
  const digits = crypto.randomInt(1000, 10000);
  return `${prefix}${digits}`;
}

/**
 * Legacy L3 cryptographic participant ID helper (kept for backwards compatibility / legacy tools).
 */
export function generateCryptographicPublicId(digits = DEFAULT_ID_DIGITS): string {
  const safeDigits = Math.max(6, Math.min(12, Math.floor(digits)));
  const min = 10 ** (safeDigits - 1);
  const maxExclusive = 10 ** safeDigits;
  const randomDigits = crypto.randomInt(min, maxExclusive);
  return `${PARTICIPANT_PUBLIC_ID_PREFIX}${randomDigits}`;
}

interface SelectDbLike {
  select: NeonHttpDatabase<typeof schema>["select"];
}

/**
 * Allocates a collision-free `TB####` / `TG####` / `TU####` Registration ID.
 * Callers must also keep DB `UNIQUE` constraint + transaction retry on SQLSTATE `23505`.
 */
export async function allocateUniqueRegistrationId(
  db: SelectDbLike,
  gender: RegistrationGender,
  maxAttempts = 10
): Promise<string> {
  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    const candidate = generateRegistrationId(gender);
    const existing = await db
      .select({ id: schema.participants.id })
      .from(schema.participants)
      .where(
        or(
          eq(schema.participants.registrationId, candidate),
          eq(schema.participants.publicId, candidate),
          eq(schema.participants.participantCode, candidate)
        )
      )
      .limit(1);
    if (existing.length === 0) {
      return candidate;
    }
  }
  throw new Error("Exhausted attempts generating a unique Registration ID.");
}

export async function allocateUniquePublicId(
  db: SelectDbLike,
  digits = DEFAULT_ID_DIGITS,
  maxAttempts = 16
): Promise<string> {
  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    const candidate = generateCryptographicPublicId(digits);
    const existing = await db
      .select({ id: schema.participants.id })
      .from(schema.participants)
      .where(eq(schema.participants.publicId, candidate))
      .limit(1);
    if (existing.length === 0) {
      return candidate;
    }
  }
  throw new Error("Exhausted attempts generating a unique cryptographic Participant ID.");
}

export interface PrefixCapacityStatus {
  prefix: RegistrationIdPrefix;
  issued: number;
  capacity: number;
  utilizationPct: number;
  warning: boolean;
}

export interface RegistrationIdCapacityReport {
  prefixes: PrefixCapacityStatus[];
  anyWarning: boolean;
  thresholdPct: number;
}

export async function getRegistrationIdCapacityReport(
  db: SelectDbLike
): Promise<RegistrationIdCapacityReport> {
  const rows = await db
    .select({
      prefix: sql<string>`substring(${schema.participants.registrationId} from 1 for 2)`,
      count: sql<number>`count(*)::int`,
    })
    .from(schema.participants)
    .where(sql`${schema.participants.registrationId} IS NOT NULL`)
    .groupBy(sql`substring(${schema.participants.registrationId} from 1 for 2)`);

  const counts = new Map<string, number>();
  for (const row of rows) {
    counts.set(row.prefix, Number(row.count) || 0);
  }

  const prefixes: RegistrationIdPrefix[] = ["TB", "TG", "TU"];
  const report = prefixes.map((prefix) => {
    const issued = counts.get(prefix) ?? 0;
    const utilizationPct = Math.round((issued / PREFIX_CAPACITY) * 1000) / 10;
    const warning = issued >= PREFIX_CAPACITY * CAPACITY_ALERT_RATIO;
    return {
      prefix,
      issued,
      capacity: PREFIX_CAPACITY,
      utilizationPct,
      warning,
    };
  });

  return {
    prefixes: report,
    anyWarning: report.some((p) => p.warning),
    thresholdPct: Math.round(CAPACITY_ALERT_RATIO * 100),
  };
}

/**
 * Legacy TRACES27-XXXXX allocator preserved only for legacy compat.
 */
export async function allocateNextParticipantCode(
  db: NeonHttpDatabase<typeof schema>
): Promise<string> {
  await db.execute(
    sql.raw("CREATE SEQUENCE IF NOT EXISTS participant_code_seq START 1 INCREMENT 1")
  );
  const res = await db.execute(sql.raw("SELECT nextval('participant_code_seq') AS seq"));
  const rows = (res as { rows?: Array<{ seq?: string | number }> }).rows;
  const seqVal = Number(rows?.[0]?.seq);
  if (!Number.isFinite(seqVal) || seqVal < 1) {
    throw new Error("Unable to allocate unique participant code from database sequence.");
  }
  return formatParticipantCode(seqVal);
}
