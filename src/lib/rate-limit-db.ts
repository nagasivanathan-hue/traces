import { sql } from "drizzle-orm";
import { withRlsContext } from "@/db/rls";
import * as schema from "@/db/schema";

export async function checkPersistentRateLimit(options: {
  bucketKey: string;
  limit: number;
  windowSeconds: number;
}): Promise<{ allowed: boolean; remaining: number }> {
  const now = new Date();
  const windowCutoff = new Date(now.getTime() - options.windowSeconds * 1000);

  return withRlsContext({ role: "system_worker" }, async (tx) => {
    const res = await tx.execute(sql`
      INSERT INTO public.rate_limit_buckets (bucket_key, window_start, hit_count, locked_until)
      VALUES (${options.bucketKey}, ${now}, 1, NULL)
      ON CONFLICT (bucket_key) DO UPDATE
      SET
        hit_count = CASE
          WHEN public.rate_limit_buckets.window_start < ${windowCutoff} THEN 1
          ELSE public.rate_limit_buckets.hit_count + 1
        END,
        window_start = CASE
          WHEN public.rate_limit_buckets.window_start < ${windowCutoff} THEN ${now}
          ELSE public.rate_limit_buckets.window_start
        END
      RETURNING hit_count
    `);

    const count = Number((res as { rows?: Array<{ hit_count?: number }> }).rows?.[0]?.hit_count ?? 1);
    return {
      allowed: count <= options.limit,
      remaining: Math.max(0, options.limit - count),
    };
  });
}

export async function countRecentFailedLookups(
  publicId: string,
  lockoutMinutes: number
): Promise<number> {
  const cutoff = new Date(Date.now() - lockoutMinutes * 60_000);
  return withRlsContext({ role: "system_worker" }, async (tx) => {
    const res = await tx.execute(sql`
      SELECT count(*)::int AS cnt
      FROM public.lookup_attempts
      WHERE public_id = ${publicId}
        AND success = false
        AND attempted_at >= ${cutoff}
    `);
    return Number((res as { rows?: Array<{ cnt?: number }> }).rows?.[0]?.cnt ?? 0);
  });
}

export async function recordLookupAttempt(input: {
  publicId: string;
  ipHash: string;
  success: boolean;
}): Promise<void> {
  await withRlsContext({ role: "system_worker" }, async (tx) => {
    await tx.insert(schema.lookupAttempts).values({
      publicId: input.publicId,
      ipHash: input.ipHash,
      success: input.success,
    });
  });
}
