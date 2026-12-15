import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { isDatabaseConfigured } from "@/db";
import { withRlsContext } from "@/db/rls";
import * as schema from "@/db/schema";
import { hashIpAddress } from "@/lib/audit";
import { getAuth, isAllowlistedAdminEmail, isAuthConfigured } from "@/lib/auth/core";
import { getAllowlistedAdminEmails } from "@/lib/env";
import {
  consumePostgresRateLimit,
  NO_STORE_ADMIN_HEADERS,
  parseValidatedAdminJson,
} from "@/lib/security/admin-request";

const loginSchema = z.object({
  email: z.string().trim().email().max(180),
  password: z.string().min(1).max(200),
});

const GENERIC_AUTH_ERROR = "Invalid email or password.";

export async function POST(request: Request) {
  if (!isAuthConfigured() || !isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "Authentication service is unavailable." },
      { status: 503, headers: NO_STORE_ADMIN_HEADERS }
    );
  }

  const rawIp = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const ipHash = hashIpAddress(rawIp) || "local";

  const parsedReq = await parseValidatedAdminJson(request, loginSchema);
  if ("response" in parsedReq) return parsedReq.response;

  const emailNorm = parsedReq.data.email.toLowerCase();

  const [ipRl, emailRl] = await Promise.all([
    consumePostgresRateLimit({ key: `admin_login_ip:${ipHash}`, limit: 15, windowSeconds: 900 }),
    consumePostgresRateLimit({ key: `admin_login_email:${emailNorm}`, limit: 8, windowSeconds: 900 }),
  ]);

  if (!ipRl.allowed || !emailRl.allowed) {
    return NextResponse.json(
      { error: "Too many sign-in attempts. Wait 15 minutes and try again." },
      { status: 429, headers: NO_STORE_ADMIN_HEADERS }
    );
  }

  const adminRow = await withRlsContext({ role: "auth_adapter" }, async (tx) => {
    const [row] = await tx
      .select({
        userId: schema.adminUsers.userId,
        email: schema.adminUsers.email,
        active: schema.adminUsers.active,
        isActive: schema.adminUsers.isActive,
        grantedByUserId: schema.adminUsers.grantedByUserId,
      })
      .from(schema.adminUsers)
      .where(and(eq(schema.adminUsers.email, emailNorm), eq(schema.adminUsers.active, true)))
      .limit(1);
    return row ?? null;
  });

  if (!adminRow || !adminRow.active || !adminRow.isActive) {
    return NextResponse.json(
      { error: GENERIC_AUTH_ERROR },
      { status: 401, headers: NO_STORE_ADMIN_HEADERS }
    );
  }

  const allowlist = new Set(getAllowlistedAdminEmails());
  if (allowlist.size > 0 && !isAllowlistedAdminEmail(emailNorm, allowlist) && !adminRow.grantedByUserId) {
    return NextResponse.json(
      { error: GENERIC_AUTH_ERROR },
      { status: 401, headers: NO_STORE_ADMIN_HEADERS }
    );
  }

  try {
    const auth = getAuth();
    const authRes = await auth.api.signInEmail({
      body: {
        email: emailNorm,
        password: parsedReq.data.password,
      },
      headers: request.headers,
      asResponse: true,
    });

    const data = (await authRes.json().catch(() => ({}))) as {
      twoFactorRedirect?: boolean;
      error?: unknown;
    };

    if (!authRes.ok) {
      return NextResponse.json(
        { error: GENERIC_AUTH_ERROR },
        { status: 401, headers: NO_STORE_ADMIN_HEADERS }
      );
    }

    const res = NextResponse.json(
      {
        ok: true,
        twoFactorRedirect: Boolean(data.twoFactorRedirect),
      },
      { status: 200, headers: NO_STORE_ADMIN_HEADERS }
    );

    const setCookie = authRes.headers.get("set-cookie");
    if (setCookie) {
      res.headers.set("set-cookie", setCookie);
    }
    return res;
  } catch {
    return NextResponse.json(
      { error: GENERIC_AUTH_ERROR },
      { status: 401, headers: NO_STORE_ADMIN_HEADERS }
    );
  }
}
