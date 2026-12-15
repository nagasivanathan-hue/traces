import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { Pool } from "@neondatabase/serverless";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { twoFactor } from "better-auth/plugins";
import { drizzle } from "drizzle-orm/neon-http";
import { neon } from "@neondatabase/serverless";
import { hashPassword } from "better-auth/crypto";
import * as schema from "../src/db/schema";

function loadEnvLocal() {
  const p = path.resolve(process.cwd(), ".env.local");
  if (!fs.existsSync(p)) return;
  for (const line of fs.readFileSync(p, "utf8").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIdx = trimmed.indexOf("=");
    if (eqIdx <= 0) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    let val = trimmed.slice(eqIdx + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) process.env[key] = val;
  }
}

async function main() {
  loadEnvLocal();
  process.env.TRACES_CLI_BOOTSTRAP = "1";

  const bootstrapEmail = process.env.ADMIN_BOOTSTRAP_EMAIL?.trim().toLowerCase();
  if (!bootstrapEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(bootstrapEmail)) {
    throw new Error(
      "ADMIN_BOOTSTRAP_EMAIL environment variable is required and must be a valid email address."
    );
  }

  const dbUrl = process.env.DIRECT_URL || process.env.DATABASE_URL;
  const authSecret = process.env.BETTER_AUTH_SECRET;
  if (!dbUrl || !authSecret || authSecret.length < 16) {
    throw new Error("DATABASE_URL and BETTER_AUTH_SECRET (>= 16 chars) are required.");
  }

  const pool = new Pool({ connectionString: dbUrl });
  try {
    const existingUser = await pool.query<{ id: string }>(
      `SELECT id FROM public."user" WHERE lower(email) = $1 LIMIT 1`,
      [bootstrapEmail]
    );

    let userId = existingUser.rows[0]?.id;
    if (!userId) {
      userId = `adm_${crypto.randomUUID().replace(/-/g, "")}`;
      const placeholderSecret = crypto.randomBytes(32).toString("base64url");
      const hashedPlaceholder = await hashPassword(placeholderSecret);

      await pool.query(
        `INSERT INTO public."user" (id, name, email, email_verified, role, two_factor_enabled)
         VALUES ($1, $2, $3, true, 'super_admin', false)`,
        [userId, "Super Admin", bootstrapEmail]
      );

      await pool.query(
        `INSERT INTO public.account (id, account_id, provider_id, user_id, password)
         VALUES ($1, $2, 'credential', $3, $4)`,
        [`acc_${crypto.randomUUID().replace(/-/g, "")}`, userId, userId, hashedPlaceholder]
      );
    }

    const mfaEnforced = process.env.ADMIN_REQUIRE_MFA !== "false";
    await pool.query(
      `INSERT INTO public.admin_users (user_id, email, role, active, is_active, mfa_enforced)
       VALUES ($1, $2, 'super_admin', true, true, $3)
       ON CONFLICT (user_id) DO UPDATE
       SET role = 'super_admin', active = true, is_active = true, updated_at = now()`,
      [userId, bootstrapEmail, mfaEnforced]
    );

    const db = drizzle(neon(dbUrl), { schema });
    const baseURL =
      process.env.BETTER_AUTH_URL || process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

    let generatedResetUrl: string | null = null;
    const auth = betterAuth({
      secret: authSecret,
      baseURL,
      database: drizzleAdapter(db, {
        provider: "pg",
        schema: {
          user: schema.users,
          session: schema.sessions,
          account: schema.accounts,
          verification: schema.verifications,
          twoFactor: schema.twoFactor,
        },
      }),
      emailAndPassword: {
        enabled: true,
        disableSignUp: true,
        resetPasswordTokenExpiresIn: 3600,
        sendResetPassword: async ({ url }) => {
          generatedResetUrl = url;
        },
      },
      plugins: [twoFactor({ issuer: "TRACES '27 Admin" })],
    });

    await auth.api.requestPasswordReset({
      body: {
        email: bootstrapEmail,
        redirectTo: `${baseURL.replace(/\/$/, "")}/admin/login?mode=reset`,
      },
    });

    console.log(`Bootstrapped super_admin record for ${bootstrapEmail} (userId=${userId}).`);
    if (generatedResetUrl) {
      console.log(`Set-password link (valid 1 hour):\n${generatedResetUrl}`);
    } else {
      console.log("Use /admin/login -> Forgot password to request a password setup link.");
    }
  } finally {
    await pool.end();
  }
}

main().catch((err) => {
  console.error("[bootstrap-admin] Error:", err instanceof Error ? err.message : String(err));
  process.exit(1);
});
