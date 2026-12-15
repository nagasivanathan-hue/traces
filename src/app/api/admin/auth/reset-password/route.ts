import { NextResponse } from "next/server";
import { z } from "zod";
import { isDatabaseConfigured } from "@/db";
import { hashIpAddress } from "@/lib/audit";
import { getAuth, isAuthConfigured } from "@/lib/auth/core";
import {
  consumePostgresRateLimit,
  NO_STORE_ADMIN_HEADERS,
  parseValidatedAdminJson,
} from "@/lib/security/admin-request";

const requestResetSchema = z.object({
  email: z.string().trim().email().max(180),
});

export async function POST(request: Request) {
  if (!isAuthConfigured() || !isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "Authentication service unavailable." },
      { status: 503, headers: NO_STORE_ADMIN_HEADERS }
    );
  }

  const parsed = await parseValidatedAdminJson(request, requestResetSchema);
  if ("response" in parsed) return parsed.response;

  const rawIp = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const ipHash = hashIpAddress(rawIp) || "local";
  const rl = await consumePostgresRateLimit({
    key: `admin_reset_ip:${ipHash}`,
    limit: 5,
    windowSeconds: 900,
  });
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many password reset requests. Wait 15 minutes and retry." },
      { status: 429, headers: NO_STORE_ADMIN_HEADERS }
    );
  }

  try {
    const auth = getAuth();
    await auth.api.requestPasswordReset({
      body: {
        email: parsed.data.email.toLowerCase(),
        redirectTo: "/admin/login?mode=reset",
      },
      headers: request.headers,
    });
  } catch {
    // Generic response prevents email enumeration
  }

  return NextResponse.json(
    {
      ok: true,
      message: "If an active staff account matches that email, a password reset link has been dispatched.",
    },
    { status: 200, headers: NO_STORE_ADMIN_HEADERS }
  );
}
