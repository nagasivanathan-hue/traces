import crypto from "node:crypto";
import { eq, sql } from "drizzle-orm";
import type { NeonHttpDatabase } from "drizzle-orm/neon-http";
import { DEFAULT_ID_DIGITS, PARTICIPANT_PUBLIC_ID_PREFIX } from "@/config/pricing";
import * as schema from "@/db/schema";

export const PARTICIPANT_ID_PREFIX = "TRACES27";
export const PARTICIPANT_ID_REGEX = /^TRACES27-\d{5,}$/;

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
 * Generates an L3 cryptographic participant ID: `TRACESTONE_27_<digits random digits>`.
 * Strictly uses Node `crypto.randomInt` (CSPRNG), never `Math.random` or sequences.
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
 * Allocates a collision-free `TRACESTONE_27_XXXXXXXX` ID against `participants.public_id`.
 * Callers must also keep DB `UNIQUE` constraint + transaction retry on SQLSTATE `23505`.
 */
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

/**
 * Legacy TRACES27-XXXXX allocator preserved only for legacy scanner/registration routes until P3 cutover.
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
