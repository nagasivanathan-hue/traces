import "server-only";
import { NextResponse } from "next/server";
import { redirect } from "next/navigation";
import { evaluateAdminAccess, type AdminCandidateUser } from "@/lib/admin-guard";
import { getSessionUser, isAuthConfigured } from "@/lib/auth/core";
import { canAccessAdminDashboard, hasAnyRole, type RoleAssignment, type StaffRole } from "@/lib/rbac";
import { NO_STORE_ADMIN_HEADERS } from "@/lib/security/admin-request";

export class AdminAuthError extends Error {
  constructor(
    public readonly status: 401 | 403,
    public readonly code: "UNAUTHENTICATED" | "FORBIDDEN_ROLE" | "NOT_ALLOWLISTED" | "MFA_REQUIRED",
    message: string
  ) {
    super(message);
    this.name = "AdminAuthError";
  }
}

function buildRoleChecker(requiredRole?: StaffRole | StaffRole[]) {
  return (roles: RoleAssignment[]) => {
    if (!requiredRole) return canAccessAdminDashboard(roles);
    const allowed = Array.isArray(requiredRole) ? requiredRole : [requiredRole];
    if (hasAnyRole(roles, ["super_admin", ...allowed])) return true;
    return false;
  };
}

/**
 * Verifies the active server session via Better Auth getSession(), ensures the user
 * holds an active row in admin_users, checks allowlist/MFA rules, and enforces role.
 */
export async function requireAdmin(
  requiredRole?: StaffRole | StaffRole[],
  options?: { allowPendingMfaSetup?: boolean }
): Promise<AdminCandidateUser> {
  if (!isAuthConfigured()) {
    throw new AdminAuthError(401, "UNAUTHENTICATED", "Admin authentication service unavailable.");
  }
  const user = await getSessionUser();
  const evaluation = evaluateAdminAccess(user, {
    permissionCheck: buildRoleChecker(requiredRole),
    allowPendingMfaSetup: options?.allowPendingMfaSetup,
  });
  if (!evaluation.ok) {
    throw new AdminAuthError(evaluation.status, evaluation.code, evaluation.error);
  }
  return evaluation.user;
}

/**
 * Convenience helper for App Router SSR /admin pages: verifies session & role,
 * redirecting unauthenticated visitors to /admin/login?next=...
 */
export async function requireAdminPage(
  nextPath: string,
  requiredRole?: StaffRole | StaffRole[],
  options?: { allowPendingMfaSetup?: boolean }
): Promise<{ user: AdminCandidateUser | null; errorCode: string | null }> {
  if (!isAuthConfigured()) {
    return { user: null, errorCode: "UNCONFIGURED" };
  }
  const sessionUser = await getSessionUser();
  if (!sessionUser) {
    redirect(`/admin/login?next=${encodeURIComponent(nextPath)}`);
  }
  const evaluation = evaluateAdminAccess(sessionUser, {
    permissionCheck: buildRoleChecker(requiredRole),
    allowPendingMfaSetup: options?.allowPendingMfaSetup ?? true,
  });
  if (!evaluation.ok) {
    return { user: null, errorCode: evaluation.code };
  }
  return { user: evaluation.user, errorCode: null };
}

/**
 * Convenience helper for /api/admin/* route handlers returning structured JSON 401/403
 * with Cache-Control: no-store and X-Robots-Tag: noindex headers.
 */
export async function requireAdminApi(
  requiredRole?: StaffRole | StaffRole[]
): Promise<{ user: AdminCandidateUser } | { response: NextResponse }> {
  try {
    const user = await requireAdmin(requiredRole);
    return { user };
  } catch (err) {
    if (err instanceof AdminAuthError) {
      return {
        response: NextResponse.json(
          { error: err.message, code: err.code },
          { status: err.status, headers: NO_STORE_ADMIN_HEADERS }
        ),
      };
    }
    return {
      response: NextResponse.json(
        { error: "Admin authorization failed.", code: "UNAUTHENTICATED" },
        { status: 401, headers: NO_STORE_ADMIN_HEADERS }
      ),
    };
  }
}
