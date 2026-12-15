import { Pool, type PoolClient } from "@neondatabase/serverless";
import { drizzle, type NeonDatabase } from "drizzle-orm/neon-serverless";
import * as schema from "./schema";

export type RlsActorRole =
  | "anon"
  | "participant"
  | "super_admin"
  | "staff"
  | "festival_admin"
  | "coordinator"
  | "event_coordinator"
  | "registration_staff"
  | "registration_desk"
  | "judge"
  | "auth_adapter"
  | "system_worker";

export interface RlsContext {
  role: RlsActorRole;
  userId?: string | null;
  participantId?: number | null;
  categorySlug?: string | null;
}

export type RlsDb = NeonDatabase<typeof schema>;

let cachedPool: Pool | null = null;

function getRlsPool(): Pool {
  if (cachedPool) return cachedPool;
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is required for RLS transactions.");
  }
  cachedPool = new Pool({ connectionString });
  return cachedPool;
}

/**
 * Executes a callback inside a PostgreSQL transaction scoped to the restricted
 * non-BYPASSRLS role `traces_app` and transaction-local `app.*` settings.
 */
export async function withRlsContext<T>(
  ctx: RlsContext,
  callback: (db: RlsDb, client: PoolClient) => Promise<T>
): Promise<T> {
  const pool = getRlsPool();
  const client = await pool.connect();

  try {
    await client.query("BEGIN");
    await client.query("SET LOCAL ROLE traces_app");
    await client.query(
      `SELECT
        set_config('app.role', $1, true),
        set_config('app.user_id', $2, true),
        set_config('app.participant_id', $3, true),
        set_config('app.category_slug', $4, true)`,
      [
        ctx.role,
        ctx.userId ?? "",
        ctx.participantId != null ? String(ctx.participantId) : "",
        ctx.categorySlug ?? "",
      ]
    );

    const db = drizzle(client, { schema });
    const result = await callback(db, client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    try {
      await client.query("ROLLBACK");
    } catch {
      // ignore rollback failure on broken socket
    }
    throw error;
  } finally {
    client.release();
  }
}

export async function closeRlsPool(): Promise<void> {
  if (cachedPool) {
    await cachedPool.end();
    cachedPool = null;
  }
}
