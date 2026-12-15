import { NextResponse } from "next/server";
import type { z } from "zod";
import { isDatabaseConfigured } from "@/db";
import { withRlsContext } from "@/db/rls";
import { checkRateLimit } from "@/lib/rate-limit";

export const NO_STORE_ADMIN_HEADERS: Record<string, string> = {
  "Cache-Control": "no-store, no-cache, must-revalidate, private",
  Pragma: "no-cache",
  "X-Robots-Tag": "noindex, nofollow, noarchive",
};

function normalizeOrigin(raw: string | null | undefined): string | null {
  if (!raw) return null;
  try {
    return new URL(raw).origin;
  } catch {
    return null;
  }
}

export function verifyMutatingOrigin(request: Request): { ok: true } | { ok: false; response: NextResponse } {
  const secFetchSite = request.headers.get("sec-fetch-site");
  if (secFetchSite === "cross-site") {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Cross-site mutation rejected.", code: "INVALID_ORIGIN" },
        { status: 403, headers: NO_STORE_ADMIN_HEADERS }
      ),
    };
  }

  const reqOrigin = normalizeOrigin(request.url);
  const allowedOrigins = new Set<string>(
    [
      reqOrigin,
      normalizeOrigin(process.env.NEXT_PUBLIC_SITE_URL),
      normalizeOrigin(process.env.BETTER_AUTH_URL),
      process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : null,
    ].filter((v): v is string => Boolean(v))
  );

  const originHeader = request.headers.get("origin");
  if (originHeader) {
    const parsedOrigin = normalizeOrigin(originHeader);
    if (!parsedOrigin || !allowedOrigins.has(parsedOrigin)) {
      return {
        ok: false,
        response: NextResponse.json(
          { error: "Request origin is not authorized.", code: "INVALID_ORIGIN" },
          { status: 403, headers: NO_STORE_ADMIN_HEADERS }
        ),
      };
    }
    return { ok: true };
  }

  // Require an explicit Origin or same-origin Referer on production mutations
  const refererOrigin = normalizeOrigin(request.headers.get("referer"));
  if (refererOrigin && !allowedOrigins.has(refererOrigin)) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Request referer is not authorized.", code: "INVALID_ORIGIN" },
        { status: 403, headers: NO_STORE_ADMIN_HEADERS }
      ),
    };
  }

  if (process.env.VERCEL_ENV === "production" && !refererOrigin) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Origin header required for mutating admin requests.", code: "MISSING_ORIGIN" },
        { status: 403, headers: NO_STORE_ADMIN_HEADERS }
      ),
    };
  }

  return { ok: true };
}

export async function parseValidatedAdminJson<TSchema extends z.ZodTypeAny>(
  request: Request,
  schema: TSchema
): Promise<{ data: z.infer<TSchema> } | { response: NextResponse }> {
  const originCheck = verifyMutatingOrigin(request);
  if (!originCheck.ok) return { response: originCheck.response };

  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.toLowerCase().includes("application/json")) {
    return {
      response: NextResponse.json(
        { error: "Content-Type must be application/json.", code: "INVALID_CONTENT_TYPE" },
        { status: 415, headers: NO_STORE_ADMIN_HEADERS }
      ),
    };
  }

  const body = await request.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return {
      response: NextResponse.json(
        {
          error: "Validation failed.",
          code: "VALIDATION_ERROR",
          details: parsed.error.flatten(),
        },
        { status: 400, headers: NO_STORE_ADMIN_HEADERS }
      ),
    };
  }

  return { data: parsed.data };
}

export async function consumePostgresRateLimit(options: {
  key: string;
  limit: number;
  windowSeconds: number;
}): Promise<{ allowed: boolean; remaining: number; currentCount: number }> {
  if (!isDatabaseConfigured()) {
    const res = checkRateLimit(options.key, options.limit, options.windowSeconds * 1000);
    return {
      allowed: res.allowed,
      remaining: res.remaining,
      currentCount: Math.max(1, options.limit - res.remaining),
    };
  }

  try {
    return await withRlsContext({ role: "system_worker" }, async (_tx, client) => {
      const res = await client.query<{
        allowed: boolean;
        remaining: number;
        current_count: number;
      }>(
        `SELECT allowed, remaining, current_count
         FROM public.consume_rate_limit($1, $2, $3)`,
        [options.key, options.limit, options.windowSeconds]
      );
      const row = res.rows[0];
      return {
        allowed: row ? Boolean(row.allowed) : true,
        remaining: row ? Number(row.remaining) : options.limit - 1,
        currentCount: row ? Number(row.current_count) : 1,
      };
    });
  } catch {
    const fallback = checkRateLimit(options.key, options.limit, options.windowSeconds * 1000);
    return {
      allowed: fallback.allowed,
      remaining: fallback.remaining,
      currentCount: Math.max(1, options.limit - fallback.remaining),
    };
  }
}
