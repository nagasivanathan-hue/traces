import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { twoFactor } from "better-auth/plugins";
import { and, eq } from "drizzle-orm";
import { headers } from "next/headers";
import { getDb, isDatabaseConfigured } from "@/db";
import { withRlsContext } from "@/db/rls";
import * as schema from "@/db/schema";
import { getAllowlistedAdminEmails, getEnv } from "./env";
import type { RoleAssignment } from "./rbac";

export function isAuthConfigured(): boolean {
  return Boolean(
    isDatabaseConfigured() &&
      process.env.BETTER_AUTH_SECRET &&
      process.env.BETTER_AUTH_SECRET.length >= 16
  );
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
    },
    plugins: [
      twoFactor({
        issuer: "TRACES '27 Admin",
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
            })
            .from(schema.adminUsers)
            .where(
              and(
                eq(schema.adminUsers.userId, session.user.id),
                eq(schema.adminUsers.active, true)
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

    const allowlisted = isAllowlistedAdminEmail(session.user.email);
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
