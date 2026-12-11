// @vitest-environment node
import fs from "node:fs";
import path from "node:path";
import { Client } from "@neondatabase/serverless";
import { describe, expect, it } from "vitest";

function resolveTestDatabaseUrl(): string | null {
  if (process.env.DATABASE_URL) return process.env.DATABASE_URL;
  const envPath = path.join(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return null;
  const raw = fs.readFileSync(envPath, "utf8");
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed.startsWith("DATABASE_URL=")) continue;
    return trimmed
      .slice("DATABASE_URL=".length)
      .trim()
      .replace(/^["']|["']$/g, "");
  }
  return null;
}

const dbUrl = resolveTestDatabaseUrl();

async function withTestClient<T>(fn: (client: Client) => Promise<T>): Promise<T> {
  const client = new Client({ connectionString: dbUrl ?? "" });
  client.on("error", () => {
    // Suppress idle WebSocket teardown noise after test transaction rollback
  });
  await client.connect();
  try {
    return await fn(client);
  } finally {
    await client.end().catch(() => {});
  }
}

describe.skipIf(!dbUrl)("P1 PostgreSQL Row Level Security & Append-Only Ledger", { timeout: 45000 }, () => {
  it("enables and forces RLS on every public table and verifies non-BYPASSRLS role traces_app", async () => {
    await withTestClient(async (client) => {
      const { rows } = await client.query<{
        tablename: string;
        rowsecurity: boolean;
        relforcerowsecurity: boolean;
      }>(`
        SELECT
          t.tablename,
          t.rowsecurity,
          c.relforcerowsecurity
        FROM pg_tables t
        JOIN pg_class c ON c.relname = t.tablename
        JOIN pg_namespace n ON n.oid = c.relnamespace AND n.nspname = t.schemaname
        WHERE t.schemaname = 'public'
        ORDER BY t.tablename
      `);

      expect(rows.length).toBeGreaterThanOrEqual(30);
      for (const row of rows) {
        expect(row.rowsecurity, `${row.tablename} missing ENABLE ROW LEVEL SECURITY`).toBe(true);
        expect(row.relforcerowsecurity, `${row.tablename} missing FORCE ROW LEVEL SECURITY`).toBe(true);
      }

      const roleCheck = await client.query<{ rolbypassrls: boolean }>(
        `SELECT rolbypassrls FROM pg_roles WHERE rolname = 'traces_app'`
      );
      expect(roleCheck.rows[0]?.rolbypassrls).toBe(false);

      const evRegConstraint = await client.query<{ indexname: string }>(
        `SELECT indexname FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'event_registrations'`
      );
      const indexNames = evRegConstraint.rows.map((r) => r.indexname);
      expect(indexNames).toContain("event_registrations_participant_event_uidx");
      expect(indexNames).toContain("event_registrations_participant_event_id_uidx");
    });
  });

  it("prevents public/anon from reading participants, payments, orders, audit_log, or user while allowing public catalog", async () => {
    await withTestClient(async (client) => {
      try {
        await client.query("BEGIN");
        await client.query("SET LOCAL ROLE traces_app");
        await client.query(`SELECT set_config('app.role', 'anon', true)`);

        const eventsRes = await client.query(`SELECT slug FROM events`);
        expect(eventsRes.rows.length).toBeGreaterThanOrEqual(22);

        const pRes = await client.query(`SELECT id FROM participants`);
        const payRes = await client.query(`SELECT id FROM payments`);
        const ordRes = await client.query(`SELECT id FROM orders`);
        const auditRes = await client.query(`SELECT id FROM audit_log`);
        const usrRes = await client.query(`SELECT id FROM "user"`);

        expect(pRes.rows).toHaveLength(0);
        expect(payRes.rows).toHaveLength(0);
        expect(ordRes.rows).toHaveLength(0);
        expect(auditRes.rows).toHaveLength(0);
        expect(usrRes.rows).toHaveLength(0);

        await expect(
          client.query(
            `INSERT INTO participants (participant_code, full_name, phone, college_name)
             VALUES ('TEST-ANON-1', 'Anon Probe', '+919999999999', 'Probe College')`
          )
        ).rejects.toThrow(/row-level security/i);
      } finally {
        await client.query("ROLLBACK").catch(() => {});
      }
    });
  });

  it("isolates participants so a participant can read only their own rows and never another's or write admin tables", async () => {
    await withTestClient(async (client) => {
      try {
        await client.query("BEGIN");

        const insA = await client.query<{ id: number }>(
          `INSERT INTO participants (participant_code, public_id, full_name, dob, phone, college_name, entitlement, source)
           VALUES ('TEST-PART-A', 'TRACESTONE_27_99000001', 'Participant Alpha', '2005-05-10', '+919000000001', 'Test College A', 'tiered', 'web')
           RETURNING id`
        );
        const insB = await client.query<{ id: number }>(
          `INSERT INTO participants (participant_code, public_id, full_name, dob, phone, college_name, entitlement, source)
           VALUES ('TEST-PART-B', 'TRACESTONE_27_99000002', 'Participant Beta', '2005-06-15', '+919000000002', 'Test College B', 'tiered', 'web')
           RETURNING id`
        );
        const idA = insA.rows[0]!.id;
        const idB = insB.rows[0]!.id;

        await client.query(
          `INSERT INTO orders (amount_paise, expires_at, participant_id, gateway_order_id)
           VALUES (53100, now() + interval '15 minutes', $1, 'ord_test_a'),
                  (61000, now() + interval '15 minutes', $2, 'ord_test_b')`,
          [idA, idB]
        );

        await client.query("SET LOCAL ROLE traces_app");
        await client.query(`SELECT set_config('app.role', 'participant', true)`);
        await client.query(`SELECT set_config('app.participant_id', $1, true)`, [String(idA)]);

        const visibleParticipants = await client.query<{ id: number; public_id: string }>(
          `SELECT id, public_id FROM participants`
        );
        expect(visibleParticipants.rows).toHaveLength(1);
        expect(visibleParticipants.rows[0]?.id).toBe(idA);

        const visibleOrders = await client.query<{ gateway_order_id: string }>(
          `SELECT gateway_order_id FROM orders`
        );
        expect(visibleOrders.rows).toHaveLength(1);
        expect(visibleOrders.rows[0]?.gateway_order_id).toBe("ord_test_a");

        await client.query("SAVEPOINT sp_before_write");
        await expect(
          client.query(`UPDATE events SET registration_open = false WHERE category_slug = 'fine-arts'`)
        ).resolves.toMatchObject({ rowCount: 0 });
        await client.query("ROLLBACK TO SAVEPOINT sp_before_write");

        await client.query("SAVEPOINT sp_audit_write");
        await expect(
          client.query(`INSERT INTO audit_log (action, entity) VALUES ('forged', 'events')`)
        ).rejects.toThrow(/row-level security/i);
        await client.query("ROLLBACK TO SAVEPOINT sp_audit_write");
      } finally {
        await client.query("ROLLBACK").catch(() => {});
      }
    });
  });

  it("scopes coordinators to their assigned category only", async () => {
    await withTestClient(async (client) => {
      try {
        await client.query("BEGIN");
        const cats = await client.query<{ category_slug: string }>(
          `SELECT DISTINCT category_slug FROM events ORDER BY category_slug ASC LIMIT 2`
        );
        const allowedCategory = cats.rows[0]!.category_slug;
        const otherCategory = cats.rows[1]!.category_slug;

        await client.query("SET LOCAL ROLE traces_app");
        await client.query(`SELECT set_config('app.role', 'coordinator', true)`);
        await client.query(`SELECT set_config('app.category_slug', $1, true)`, [allowedCategory]);

        const ownUpdate = await client.query(
          `UPDATE events SET registration_open = registration_open WHERE category_slug = $1`,
          [allowedCategory]
        );
        expect(ownUpdate.rowCount).toBeGreaterThan(0);

        const otherUpdate = await client.query(
          `UPDATE events SET registration_open = registration_open WHERE category_slug = $1`,
          [otherCategory]
        );
        expect(otherUpdate.rowCount).toBe(0);
      } finally {
        await client.query("ROLLBACK").catch(() => {});
      }
    });
  });

  it("allows super_admin writes and enforces append-only immutability on points_ledger", async () => {
    await withTestClient(async (client) => {
      try {
        await client.query("BEGIN");
        const col = await client.query<{ id: number }>(
          `SELECT id FROM colleges ORDER BY id ASC LIMIT 1`
        );
        const ev = await client.query<{ slug: string }>(
          `SELECT slug FROM events ORDER BY slug ASC LIMIT 1`
        );
        const collegeId = col.rows[0]!.id;
        const eventSlug = ev.rows[0]!.slug;

        await client.query("SET LOCAL ROLE traces_app");
        await client.query(`SELECT set_config('app.role', 'super_admin', true)`);

        const ins = await client.query<{ id: number }>(
          `INSERT INTO points_ledger (college_id, event_slug, points_delta, reason)
           VALUES ($1, $2, 10, 'P1 append-only test')
           RETURNING id`,
          [collegeId, eventSlug]
        );
        const ledgerId = ins.rows[0]!.id;

        const rlsUpd = await client.query(`UPDATE points_ledger SET points_delta = 99 WHERE id = $1`, [
          ledgerId,
        ]);
        expect(rlsUpd.rowCount).toBe(0);

        const rlsDel = await client.query(`DELETE FROM points_ledger WHERE id = $1`, [ledgerId]);
        expect(rlsDel.rowCount).toBe(0);

        await client.query("RESET ROLE");
        await client.query("SAVEPOINT sp_ledger_upd");
        await expect(
          client.query(`UPDATE points_ledger SET points_delta = 99 WHERE id = $1`, [ledgerId])
        ).rejects.toThrow(/append-only/i);
        await client.query("ROLLBACK TO SAVEPOINT sp_ledger_upd");

        await client.query("SAVEPOINT sp_ledger_del");
        await expect(
          client.query(`DELETE FROM points_ledger WHERE id = $1`, [ledgerId])
        ).rejects.toThrow(/append-only/i);
        await client.query("ROLLBACK TO SAVEPOINT sp_ledger_del");
      } finally {
        await client.query("ROLLBACK").catch(() => {});
      }
    });
  });
});
