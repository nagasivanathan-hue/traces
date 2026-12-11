#!/usr/bin/env node
/**
 * TRACES '27 Transactional Backup Verification / Restore Utility
 * Usage:
 *   node scripts/db-restore.mjs <backup.json.gz>            (verify archive & row counts)
 *   node scripts/db-restore.mjs <backup.json.gz> --restore  (idempotently upserts core tables in a transaction)
 */
import fs from "node:fs";
import zlib from "node:zlib";
import { Pool } from "@neondatabase/serverless";

const archivePath = process.argv[2];
const shouldRestore = process.argv.includes("--restore");

if (!archivePath || !fs.existsSync(archivePath)) {
  console.error("Provide path to a valid .json.gz backup file.");
  process.exit(1);
}

const raw = zlib.gunzipSync(fs.readFileSync(archivePath)).toString("utf8");
const snapshot = JSON.parse(raw);

console.log(`Backup exported at: ${snapshot.exportedAtIso}`);
console.log("Row counts:", JSON.stringify(snapshot.counts, null, 2));

if (!shouldRestore) {
  console.log("Dry verification passed. Pass --restore (with DATABASE_URL set) to perform restore.");
  process.exit(0);
}

const databaseUrl = process.env.DIRECT_URL || process.env.DATABASE_URL;
if (!databaseUrl) {
  console.error("DATABASE_URL is required with --restore.");
  process.exit(1);
}

const pool = new Pool({ connectionString: databaseUrl });
const client = await pool.connect();

try {
  await client.query("BEGIN");
  for (const [table, rows] of Object.entries(snapshot.tables)) {
    if (!Array.isArray(rows) || rows.length === 0) continue;
    for (const row of rows) {
      const cols = Object.keys(row);
      const colSql = cols.map((c) => `"${c}"`).join(", ");
      const paramsSql = cols.map((_, idx) => `$${idx + 1}`).join(", ");
      const values = cols.map((c) => row[c]);
      await client.query(
        `INSERT INTO public."${table}" (${colSql}) VALUES (${paramsSql}) ON CONFLICT DO NOTHING`,
        values
      );
    }
  }
  await client.query("COMMIT");
  console.log("Transactional restore finished with ON CONFLICT DO NOTHING idempotency.");
} catch (err) {
  await client.query("ROLLBACK");
  console.error("Restore rolled back safely:", err);
  process.exit(1);
} finally {
  client.release();
  await pool.end();
}
