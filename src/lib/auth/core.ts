import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { twoFactor } from "better-auth/plugins";
import { and, eq } from "drizzle-orm";
import { headers } from "next/headers";
import { getDb, isDatabaseConfigured } from "@/db";
import { withRlsContext } from "@/db/rls";
import * as schema from "@/db/schema";
import { getAllowlistedAdminEmails, getEnv } from "@/lib/env";
import type { RoleAssignment } from "@/lib/rbac";

export const ADMIN_SESSION_IDLE_SECONDS = 30 * 60; // 30 minutes idle timeout
export const ADMIN_SESSION_ABSOLUTE_MS = 12 * 60 * 60 * 1000; // 12 hours absolute cap

export function isAuthConfigured(): boolean {
  return Boolean(
    isDatabaseConfigured() &&
      process.env.BETTER_AUTH_SECRET &&
      process.env.BETTER_AUTH_SECRET.length >= 16
  );
}

async function deliverAdminResetLink(userEmail: string, resetUrl: string): Promise<void> {
  const resendApiKey = process.env.RESEND_API_KEY;
  const fromEmail = process.env.EMAIL_FROM;
  if (resendApiKey && fromEmail) {
    await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${resendApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: fromEmail.includes("<") ? fromEmail : `TRACES Cultural <${fromEmail}>`,
        to: [userEmail],
        subject: "TRACES’27 Admin Password Setup / Reset",
        text: [
          "A password setup/reset link was requested for your TRACES’27 Admin account.",
          "",
          `Open this one-time link (valid for 60 minutes): ${resetUrl}`,
          "",
          "If you did not request this, ignore this message.",
        ].join("\n"),
      }),
    }).catch(() => {});
    return;
  }

  if (process.env.TRACES_CLI_BOOTSTRAP === "1") {
    console.log(`\n[bootstrap-admin] One-time password setup URL for ${userEmail}:\n${resetUrl}\n`);
  }
}

function createAuth() {
  const db = getDb();
  return betterAuth({
    secret: process.env.BETTER_AUTH_SECRET,
    baseURL:
      process.env.BETTER_AUTH_URL || process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000",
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
      sendResetPassword: async ({ user, url }) => {
        await deliverAdminResetLink(user.email, url);
      },
    },
    session: {
      expiresIn: ADMIN_SESSION_IDLE_SECONDS,
      updateAge: 5 * 60,
    },
    advanced: {
      useSecureCookies: process.env.NODE_ENV === "production",
      defaultCookieAttributes: {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
      },
    },
    plugins: [
      twoFactor({
        issuer: "TRACES’27 Admin",
      }),
      nextCookies(),
    ],
  });
}

let cachedAuth: ReturnType<typeof createAuth> | null = null;

export function getAuth() {
  if (cachedAuth) return cachedAuth;
  if (!isAuthConfigured()) {
    throw new Error(
      "Authentication requires DATABASE_URL and BETTER_AUTH_SECRET (>= 16 chars) to be configured."
    );
  }
  cachedAuth = createAuth();
  return cachedAuth;
}

export function isAllowlistedAdminEmail(
  email: string | null | undefined,
  overrideAllowlist?: ReadonlySet<string>
): boolean {
  if (!email || !email.trim()) return false;
  const allowlist = overrideAllowlist ?? new Set(getAllowlistedAdminEmails());
  if (allowlist.size === 0) return false;
  return allowlist.has(email.trim().toLowerCase());
}

export function isAdminMfaRequired(): boolean {
  return getEnv().ADMIN_REQUIRE_MFA;
}

export async function getSessionUser() {
  if (!isAuthConfigured()) {
    return null;
  }
  try {
    const auth = getAuth();
    const session = await auth.api.getSession({
      headers: await headers(),
    });
    if (!session?.user) return null;

    const createdAtRaw = (session.session as { createdAt?: Date | string } | undefined)?.createdAt;
    if (createdAtRaw) {
      const createdAtMs = new Date(createdAtRaw).getTime();
      if (Number.isFinite(createdAtMs) && Date.now() - createdAtMs > ADMIN_SESSION_ABSOLUTE_MS) {
        return null;
      }
    }

    const [adminUserRows, legacyRoleRows, userRow] = await withRlsContext(
      { role: "auth_adapter", userId: session.user.id },
      (tx) =>
        Promise.all([
          tx
            .select({
              role: schema.adminUsers.role,
              assignedCategorySlug: schema.adminUsers.assignedCategorySlug,
              assignedEventSlug: schema.adminUsers.assignedEventSlug,
              mfaEnforced: schema.adminUsers.mfaEnforced,
              grantedByUserId: schema.adminUsers.grantedByUserId,
            })
            .from(schema.adminUsers)
            .where(
              and(
                eq(schema.adminUsers.userId, session.user.id),
                eq(schema.adminUsers.active, true),
                eq(schema.adminUsers.isActive, true)
              )
            ),
          tx
            .select({
              role: schema.adminRoles.role,
              assignedClub: schema.adminRoles.assignedClub,
              assignedEventSlug: schema.adminRoles.assignedEventSlug,
              assignedCollegeName: schema.adminRoles.assignedCollegeName,
            })
            .from(schema.adminRoles)
            .where(eq(schema.adminRoles.userId, session.user.id)),
          tx
            .select({
              twoFactorEnabled: schema.users.twoFactorEnabled,
            })
            .from(schema.users)
            .where(eq(schema.users.id, session.user.id))
            .limit(1),
        ])
    );

    const adminRoles: RoleAssignment[] = [
      ...adminUserRows.map((r) => ({
        role: r.role,
        assignedCategorySlug: r.assignedCategorySlug,
        assignedEventSlug: r.assignedEventSlug,
      })),
      ...legacyRoleRows,
    ];

    const configuredAllowlist = new Set(getAllowlistedAdminEmails());
    const hasGrantedDbAdmin = adminUserRows.some((r) => Boolean(r.grantedByUserId));
    const allowlisted =
      configuredAllowlist.size > 0
        ? isAllowlistedAdminEmail(session.user.email, configuredAllowlist) || hasGrantedDbAdmin
        : adminUserRows.length > 0;

    const twoFactorEnabled = Boolean(
      userRow[0]?.twoFactorEnabled ??
        (session.user as { twoFactorEnabled?: boolean }).twoFactorEnabled
    );
    const perUserMfaEnforced = adminUserRows.some((r) => r.mfaEnforced);
    const requireMfa = isAdminMfaRequired() || perUserMfaEnforced;

    return {
      ...session.user,
      adminRoles,
      isAllowlistedAdmin: allowlisted,
      twoFactorEnabled,
      mfaSatisfied: !requireMfa || twoFactorEnabled,
    };
  } catch {
    return null;
  }
}
