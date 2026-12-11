#!/usr/bin/env node
/**
 * Scheduled / On-Demand Logical Postgres Backup (Pure Node — no local pg_dump required).
 * Writes a gzipped JSON snapshot into .backups/traces-backup-<timestamp>.json.gz
 */
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { Pool } from "@neondatabase/serverless";

function loadEnvLocal() {
  const envPath = path.join(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const t = line.trim();
    if (!t || t.startsWith("#")) continue;
    const eq = t.indexOf("=");
    if (eq === -1) continue;
    const k = t.slice(0, eq).trim();
    const v = t.slice(eq + 1).trim().replace(/^["']|["']$/g, "");
    if (!process.env[k]) process.env[k] = v;
  }
}

loadEnvLocal();
const databaseUrl = process.env.DIRECT_URL || process.env.DATABASE_URL;
if (!databaseUrl) {
  console.error("DATABASE_URL or DIRECT_URL is required for backup.");
  process.exit(1);
}

// Dependency-ordered tables (omits ephemeral auth session/verification tokens)
const BACKUP_TABLES = [
  "festival_settings",
  "categories",
  "venues",
  "events",
  "schedules",
  "colleges",
  "college_aliases",
  "participants",
  "teams",
  "registrations",
  "event_registrations",
  "orders",
  "payments",
  "attendance",
  "points_config",
  "results",
  "points_ledger",
  "leaderboard_snapshots",
  "team_profiles",
  "announcements",
  "sponsors",
  "gallery",
  "faqs",
  "consent_log",
  "deletion_requests",
  "audit_log",
  "admin_users",
];

const outDir = path.join(process.cwd(), ".backups");
fs.mkdirSync(outDir, { recursive: true });
const stamp = new Date().toISOString().replace(/[:.]/g, "-");
const outPath = path.join(outDir, `traces-backup-${stamp}.json.gz`);

const pool = new Pool({ connectionString: databaseUrl });
try {
  const snapshot = {
    version: 1,
    exportedAtIso: new Date().toISOString(),
    tables: {},
    counts: {},
  };

  for (const table of BACKUP_TABLES) {
    const res = await pool.query(`SELECT * FROM public."${table}"`);
    snapshot.tables[table] = res.rows;
    snapshot.counts[table] = res.rowCount ?? res.rows.length;
  }

  const gz = zlib.gzipSync(Buffer.from(JSON.stringify(snapshot), "utf8"));
  fs.writeFileSync(outPath, gz);
  console.log(`Backup written cleanly to ${outPath} (${gz.length} bytes compressed).`);
  console.log(JSON.stringify(snapshot.counts, null, 2));
} finally {
  await pool.end();
}
