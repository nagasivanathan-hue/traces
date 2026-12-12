#!/usr/bin/env node
/**
 * DPDP Act 2023 Post-Festival Retention Purge Script
 * Usage:
 *   node scripts/dpdp-purge.mjs            (dry-run report only)
 *   node scripts/dpdp-purge.mjs --commit   (redacts approved queue OR all PII once DATA_RETENTION_DAYS after fest end has elapsed)
 */
import fs from "node:fs";
import path from "node:path";
import { Pool } from "@neondatabase/serverless";

function loadEnvLocal() {
  const envPath = path.join(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const k = trimmed.slice(0, eq).trim();
    const v = trimmed.slice(eq + 1).trim().replace(/^["']|["']$/g, "");
    if (!process.env[k]) process.env[k] = v;
  }
}

loadEnvLocal();
const commit = process.argv.includes("--commit");
const retentionDays = Math.max(1, Number.parseInt(process.env.DATA_RETENTION_DAYS || "90", 10) || 90);
const festEndIso = "2027-01-24T20:00:00+05:30";
const cutoffDate = new Date(Date.parse(festEndIso) + retentionDays * 86_400_000);
const retentionExpired = Date.now() >= cutoffDate.getTime();

const databaseUrl = process.env.DIRECT_URL || process.env.DATABASE_URL;
if (!databaseUrl) {
  console.error("DATABASE_URL is not configured.");
  process.exit(1);
}

const pool = new Pool({ connectionString: databaseUrl });

try {
  const approvedQueue = await pool.query(
    `SELECT id, participant_id, public_id
     FROM public.deletion_requests
     WHERE status = 'approved' AND participant_id IS NOT NULL`
  );

  const expiredCountRes = retentionExpired
    ? await pool.query(`SELECT count(*)::int AS cnt FROM public.participants WHERE deleted_at IS NULL`)
    : { rows: [{ cnt: 0 }] };

  console.log(
    JSON.stringify(
      {
        mode: commit ? "COMMIT" : "DRY_RUN",
        retentionDays,
        cutoffIso: cutoffDate.toISOString(),
        retentionExpired,
        approvedQueueCount: approvedQueue.rowCount ?? 0,
        expiredParticipantsEligible: expiredCountRes.rows[0]?.cnt ?? 0,
      },
      null,
      2
    )
  );

  if (!commit) {
    process.exit(0);
  }

  for (const row of approvedQueue.rows) {
    await pool.query(
      `UPDATE public.participants
       SET full_name = '[REDACTED BY DPDP ERASURE]',
           phone = '[REDACTED]',
           email = NULL,
           dob = NULL,
           department = NULL,
           profile_image_url = NULL,
           college_id_card_url = NULL,
           deleted_at = now(),
           updated_at = now()
       WHERE id = $1 AND deleted_at IS NULL`,
      [row.participant_id]
    );
    await pool.query(
      `UPDATE public.deletion_requests
       SET status = 'purged', resolved_at = now(), notes = COALESCE(notes, 'Purged by dpdp-purge.mjs')
       WHERE id = $1`,
      [row.id]
    );
  }

  if (retentionExpired) {
    await pool.query(
      `UPDATE public.participants
       SET full_name = '[REDACTED BY RETENTION POLICY]',
           phone = '[REDACTED]',
           email = NULL,
           dob = NULL,
           department = NULL,
           profile_image_url = NULL,
           college_id_card_url = NULL,
           deleted_at = now(),
           updated_at = now()
       WHERE deleted_at IS NULL`
    );
  }

  console.log("DPDP purge run completed cleanly.");
} finally {
  await pool.end();
}
