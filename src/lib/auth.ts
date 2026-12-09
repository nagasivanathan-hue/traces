import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { headers } from "next/headers";
import { eq } from "drizzle-orm";
import { getDb, isDatabaseConfigured } from "@/db";
import * as schema from "@/db/schema";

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
      },
    }),
    emailAndPassword: {
      enabled: true,
    },
    plugins: [nextCookies()],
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

    const db = getDb();
    const roleRows = await db
      .select({
        role: schema.adminRoles.role,
        assignedClub: schema.adminRoles.assignedClub,
        assignedEventSlug: schema.adminRoles.assignedEventSlug,
        assignedCollegeName: schema.adminRoles.assignedCollegeName,
      })
      .from(schema.adminRoles)
      .where(eq(schema.adminRoles.userId, session.user.id));

    return {
      ...session.user,
      adminRoles: roleRows,
    };
  } catch {
    return null;
  }
}
