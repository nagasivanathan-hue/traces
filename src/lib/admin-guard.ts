import { NextResponse } from "next/server";
import { getSessionUser } from "./auth";
import { canAccessAdminDashboard, type RoleAssignment } from "./rbac";

export interface AdminCandidateUser {
  id: string;
  email: string;
  name?: string | null;
  adminRoles: RoleAssignment[];
  isAllowlistedAdmin: boolean;
  twoFactorEnabled: boolean;
  mfaSatisfied: boolean;
}

export type AdminAccessEvaluation =
  | { ok: true; user: AdminCandidateUser }
  | {
      ok: false;
      status: 401 | 403;
      code: "UNAUTHENTICATED" | "FORBIDDEN_ROLE" | "NOT_ALLOWLISTED" | "MFA_REQUIRED";
      error: string;
    };

export function evaluateAdminAccess(
  user: AdminCandidateUser | null | undefined,
  options?: {
    permissionCheck?: (roles: RoleAssignment[]) => boolean;
    allowPendingMfaSetup?: boolean;
  }
): AdminAccessEvaluation {
  if (!user) {
    return {
      ok: false,
      status: 401,
      code: "UNAUTHENTICATED",
      error: "Admin authentication required.",
    };
  }

  const checkRole = options?.permissionCheck ?? canAccessAdminDashboard;
  if (!checkRole(user.adminRoles)) {
    return {
      ok: false,
      status: 403,
      code: "FORBIDDEN_ROLE",
      error: "Authorized admin staff role required.",
    };
  }

  if (!user.isAllowlistedAdmin) {
    return {
      ok: false,
      status: 403,
      code: "NOT_ALLOWLISTED",
      error: "Account email is not on the authorized admin allowlist.",
    };
  }

  if (!options?.allowPendingMfaSetup && !user.mfaSatisfied) {
    return {
      ok: false,
      status: 403,
      code: "MFA_REQUIRED",
      error: "TOTP two-factor authentication must be enabled before performing admin actions.",
    };
  }

  return { ok: true, user };
}

export async function requireAdminApiUser(options?: {
  permissionCheck?: (roles: RoleAssignment[]) => boolean;
}): Promise<{ user: AdminCandidateUser } | { response: NextResponse }> {
  const sessionUser = await getSessionUser();
  const evaluation = evaluateAdminAccess(sessionUser, options);
  if (!evaluation.ok) {
    return {
      response: NextResponse.json(
        { error: evaluation.error, code: evaluation.code },
        {
          status: evaluation.status,
          headers: {
            "Cache-Control": "no-store",
            "X-Robots-Tag": "noindex, nofollow, noarchive",
          },
        }
      ),
    };
  }
  return { user: evaluation.user };
}
