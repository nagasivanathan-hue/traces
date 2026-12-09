import { and, eq, sql } from "drizzle-orm";
import { BASE_FEE_PAISE } from "@/config/pricing";
import { eventsData } from "@/data/events";
import { withRlsContext, type RlsActorRole } from "@/db/rls";
import * as schema from "@/db/schema";
import { recordAuditLog } from "@/lib/audit";
import { getEnv } from "@/lib/env";
import { allocateUniquePublicId } from "@/lib/participant-id";
import { normalizeDob, normalizeIndianMobile } from "@/lib/registrations/schemas";

export interface LegacyCsvMapping {
  fullName: string;
  dob: string;
  mobile: string;
  collegeName: string;
  department?: string;
  yearOfStudy?: string;
  email?: string;
  paymentStatus: string;
  events?: string;
  utrReference?: string;
}

export interface ParsedLegacyRow {
  rowIndex: number;
  status: "valid_new" | "duplicate_csv" | "duplicate_db" | "invalid";
  reason?: string;
  fullName: string;
  dob: string | null;
  mobile: string | null;
  email: string | null;
  collegeName: string;
  department: string | null;
  yearOfStudy: string | null;
  paymentStatus: string;
  eventSlugs: string[];
  utrReference: string | null;
}

export interface LegacyDryRunResult {
  headers: string[];
  totalRows: number;
  validNewCount: number;
  duplicateCsvCount: number;
  duplicateDbCount: number;
  invalidCount: number;
  rows: ParsedLegacyRow[];
}

export interface LegacyCommitResult {
  importedCount: number;
  skippedDuplicates: number;
  invalidCount: number;
  assigned: Array<{
    fullName: string;
    mobile: string;
    publicId: string;
    entitlement: "all_events";
    paymentStatus: string;
  }>;
}

/**
 * RFC 4180 CSV parser returning rows of strings.
 */
export function parseCsvText(csvText: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;

  for (let i = 0; i < csvText.length; i += 1) {
    const ch = csvText[i]!;
    if (inQuotes) {
      if (ch === '"') {
        if (csvText[i + 1] === '"') {
          field += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(field.trim());
      field = "";
    } else if (ch === "\n") {
      row.push(field.trim());
      if (row.some((c) => c.length > 0)) rows.push(row);
      row = [];
      field = "";
    } else if (ch !== "\r") {
      field += ch;
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field.trim());
    if (row.some((c) => c.length > 0)) rows.push(row);
  }

  return rows;
}

/** Accepts YYYY-MM-DD, DD/MM/YYYY, or DD-MM-YYYY from Google Form exports. */
export function parseFlexibleDob(raw: string | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  const isoMatch = normalizeDob(trimmed);
  if (isoMatch) return isoMatch;

  const dmy = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/.exec(trimmed);
  if (!dmy) return null;
  const candidate = `${dmy[3]}-${dmy[2]!.padStart(2, "0")}-${dmy[1]!.padStart(2, "0")}`;
  return normalizeDob(candidate);
}

const VALID_PAYMENT_STATUSES = new Set(["paid", "verified", "pending", "failed", "refunded"]);

export function mapLegacyPaymentStatus(raw: string | undefined): string | null {
  if (!raw || !raw.trim()) return null;
  const norm = raw.trim().toLowerCase();
  if (VALID_PAYMENT_STATUSES.has(norm)) return norm;
  if (norm.includes("confirm") || norm.includes("success") || norm.includes("complete")) {
    return "paid";
  }
  return null;
}

export function resolveEventSlugsFromCsv(raw: string | undefined): string[] {
  if (!raw || !raw.trim()) return [];
  const tokens = raw
    .split(/[;|,]/)
    .map((t) => t.trim().toLowerCase())
    .filter(Boolean);
  const matched = new Set<string>();
  for (const token of tokens) {
    const found = eventsData.find(
      (e) => e.slug.toLowerCase() === token || e.title.toLowerCase() === token
    );
    if (found) matched.add(found.slug);
  }
  return Array.from(matched);
}

export function buildLegacyDedupeKey(mobile: string, dob: string, fullName: string): string {
  return `${mobile}::${dob}::${fullName.trim().toLowerCase()}`;
}

export async function analyzeLegacyCsv(
  csvText: string,
  mapping: LegacyCsvMapping,
  existingDbKeys?: Set<string>
): Promise<LegacyDryRunResult> {
  const table = parseCsvText(csvText);
  if (table.length < 2) {
    return {
      headers: table[0] ?? [],
      totalRows: 0,
      validNewCount: 0,
      duplicateCsvCount: 0,
      duplicateDbCount: 0,
      invalidCount: 0,
      rows: [],
    };
  }

  const headers = table[0]!;
  const colIndex = new Map<string, number>();
  headers.forEach((h, idx) => colIndex.set(h, idx));

  const getVal = (row: string[], colName: string | undefined): string => {
    if (!colName) return "";
    const idx = colIndex.get(colName);
    return idx === undefined ? "" : (row[idx] ?? "").trim();
  };

  const dbKeys = existingDbKeys ?? new Set<string>();
  const seenInCsv = new Set<string>();
  const parsedRows: ParsedLegacyRow[] = [];

  for (let i = 1; i < table.length; i += 1) {
    const rawRow = table[i]!;
    const fullName = getVal(rawRow, mapping.fullName);
    const dob = parseFlexibleDob(getVal(rawRow, mapping.dob));
    const mobile = normalizeIndianMobile(getVal(rawRow, mapping.mobile));
    const collegeName = getVal(rawRow, mapping.collegeName);
    const department = getVal(rawRow, mapping.department) || null;
    const yearOfStudy = getVal(rawRow, mapping.yearOfStudy) || null;
    const emailRaw = getVal(rawRow, mapping.email).toLowerCase();
    const email = emailRaw && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailRaw) ? emailRaw : null;
    const paymentStatus = mapLegacyPaymentStatus(getVal(rawRow, mapping.paymentStatus));
    const eventSlugs = resolveEventSlugsFromCsv(getVal(rawRow, mapping.events));
    const utrReference = getVal(rawRow, mapping.utrReference) || null;

    if (!fullName || !dob || !mobile || !collegeName || !paymentStatus) {
      const missing: string[] = [];
      if (!fullName) missing.push("fullName");
      if (!dob) missing.push("dob");
      if (!mobile) missing.push("mobile");
      if (!collegeName) missing.push("collegeName");
      if (!paymentStatus) missing.push("paymentStatus");
      parsedRows.push({
        rowIndex: i + 1,
        status: "invalid",
        reason: `Invalid or missing: ${missing.join(", ")}`,
        fullName,
        dob,
        mobile,
        email,
        collegeName,
        department,
        yearOfStudy,
        paymentStatus: paymentStatus ?? "unknown",
        eventSlugs,
        utrReference,
      });
      continue;
    }

    const key = buildLegacyDedupeKey(mobile, dob, fullName);
    if (seenInCsv.has(key)) {
      parsedRows.push({
        rowIndex: i + 1,
        status: "duplicate_csv",
        reason: "Duplicate entry inside CSV (same mobile + DOB + name)",
        fullName,
        dob,
        mobile,
        email,
        collegeName,
        department,
        yearOfStudy,
        paymentStatus,
        eventSlugs,
        utrReference,
      });
      continue;
    }
    seenInCsv.add(key);

    if (dbKeys.has(key)) {
      parsedRows.push({
        rowIndex: i + 1,
        status: "duplicate_db",
        reason: "Already registered in database (same mobile + DOB + name)",
        fullName,
        dob,
        mobile,
        email,
        collegeName,
        department,
        yearOfStudy,
        paymentStatus,
        eventSlugs,
        utrReference,
      });
      continue;
    }

    parsedRows.push({
      rowIndex: i + 1,
      status: "valid_new",
      fullName,
      dob,
      mobile,
      email,
      collegeName,
      department,
      yearOfStudy,
      paymentStatus,
      eventSlugs,
      utrReference,
    });
  }

  return {
    headers,
    totalRows: parsedRows.length,
    validNewCount: parsedRows.filter((r) => r.status === "valid_new").length,
    duplicateCsvCount: parsedRows.filter((r) => r.status === "duplicate_csv").length,
    duplicateDbCount: parsedRows.filter((r) => r.status === "duplicate_db").length,
    invalidCount: parsedRows.filter((r) => r.status === "invalid").length,
    rows: parsedRows,
  };
}

export async function runLegacyDryRun(
  csvText: string,
  mapping: LegacyCsvMapping,
  actor: { role: RlsActorRole; userId: string }
): Promise<LegacyDryRunResult> {
  const existingKeys = await withRlsContext(
    { role: actor.role, userId: actor.userId },
    async (tx) => {
      const existing = await tx
        .select({
          fullName: schema.participants.fullName,
          dob: schema.participants.dob,
          phone: schema.participants.phone,
        })
        .from(schema.participants);
      const keys = new Set<string>();
      for (const p of existing) {
        if (p.dob && p.phone && p.fullName) {
          keys.add(buildLegacyDedupeKey(p.phone, p.dob, p.fullName));
        }
      }
      return keys;
    }
  );

  return analyzeLegacyCsv(csvText, mapping, existingKeys);
}

export async function commitLegacyImport(
  csvText: string,
  mapping: LegacyCsvMapping,
  actor: { role: RlsActorRole; userId: string; email: string }
): Promise<LegacyCommitResult> {
  const env = getEnv();
  const preview = await runLegacyDryRun(csvText, mapping, actor);
  const validRows = preview.rows.filter((r) => r.status === "valid_new");

  const assigned: LegacyCommitResult["assigned"] = [];

  await withRlsContext({ role: "super_admin", userId: actor.userId }, async (tx) => {
    for (const row of validRows) {
      if (!row.dob || !row.mobile) continue;

      // Double check inside commit transaction
      const dupCheck = await tx
        .select({ id: schema.participants.id })
        .from(schema.participants)
        .where(
          and(
            eq(schema.participants.phone, row.mobile),
            eq(schema.participants.dob, row.dob),
            sql`lower(trim(${schema.participants.fullName})) = ${row.fullName.trim().toLowerCase()}`
          )
        )
        .limit(1);
      if (dupCheck.length > 0) continue;

      let collegeId: number | null = null;
      const [existingCol] = await tx
        .select({ id: schema.colleges.id })
        .from(schema.colleges)
        .where(
          sql`lower(trim(coalesce(${schema.colleges.canonicalName}, ${schema.colleges.name}))) = ${row.collegeName.trim().toLowerCase()}`
        )
        .limit(1);

      if (existingCol) {
        collegeId = existingCol.id;
      } else {
        const [newCol] = await tx
          .insert(schema.colleges)
          .values({
            name: row.collegeName,
            canonicalName: row.collegeName,
            status: "pending",
            verified: false,
          })
          .returning({ id: schema.colleges.id });
        collegeId = newCol?.id ?? null;
      }

      const publicId = await allocateUniquePublicId(tx, env.ID_DIGITS);
      const [participant] = await tx
        .insert(schema.participants)
        .values({
          publicId,
          participantCode: publicId,
          fullName: row.fullName,
          dob: row.dob,
          email: row.email,
          phone: row.mobile,
          collegeId,
          collegeName: row.collegeName,
          department: row.department,
          yearOfStudy: row.yearOfStudy,
          entitlement: "all_events",
          source: "legacy_import",
        })
        .returning();

      if (!participant) continue;

      const [reg] = await tx
        .insert(schema.registrations)
        .values({
          regCode: publicId,
          leaderParticipantId: participant.id,
          primaryEventSlug: row.eventSlugs[0] ?? null,
          selectedEventSlugs: row.eventSlugs,
          status: row.paymentStatus,
          totalFeeInr: 531,
        })
        .returning();

      if (reg) {
        for (const slug of row.eventSlugs) {
          await tx
            .insert(schema.eventRegistrations)
            .values({
              registrationId: reg.id,
              participantId: participant.id,
              eventSlug: slug,
              status: "registered",
            })
            .onConflictDoNothing();
        }

        await tx.insert(schema.payments).values({
          registrationId: reg.id,
          amountInr: 531,
          amountPaise: BASE_FEE_PAISE,
          currency: "INR",
          provider: "google_form",
          utrReference: row.utrReference,
          status: row.paymentStatus,
          verifiedByUserId: row.paymentStatus === "paid" || row.paymentStatus === "verified" ? actor.userId : null,
          verifiedAt: row.paymentStatus === "paid" || row.paymentStatus === "verified" ? new Date() : null,
        });
      }

      assigned.push({
        fullName: participant.fullName,
        mobile: participant.phone,
        publicId,
        entitlement: "all_events",
        paymentStatus: row.paymentStatus,
      });
    }
  });

  await recordAuditLog({
    actorUserId: actor.userId,
    actorEmail: actor.email,
    action: "legacy_google_form_import",
    entity: "participants",
    after: {
      importedCount: assigned.length,
      skippedDuplicates: preview.duplicateCsvCount + preview.duplicateDbCount,
      invalidCount: preview.invalidCount,
    },
  });

  return {
    importedCount: assigned.length,
    skippedDuplicates: preview.duplicateCsvCount + preview.duplicateDbCount,
    invalidCount: preview.invalidCount,
    assigned,
  };
}
