import { sql } from "drizzle-orm";
import type { NeonHttpDatabase } from "drizzle-orm/neon-http";
import type * as schema from "@/db/schema";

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

/**
 * Generates an atomic, collision-free TRACES27-XXXXX identifier on the backend
 * backed by a PostgreSQL sequence (`participant_code_seq`) so simultaneous registrations
 * can never produce duplicate IDs or leak raw sequential row IDs directly.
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
