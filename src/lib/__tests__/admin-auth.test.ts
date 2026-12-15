import { describe, expect, it } from "vitest";
import { evaluateAdminAccess, type AdminCandidateUser } from "../admin-guard";
import { isAllowlistedAdminEmail } from "../auth";
import {
  canAccessAdminDashboard,
  canEnterResults,
  canManageRoles,
  canPublishResults,
  canScanEvent,
  resolveCoordinatorCategory,
} from "../rbac";

const baseAdmin: AdminCandidateUser = {
  id: "usr-1",
  email: "convener@tce.edu",
  name: "Convener",
  adminRoles: [{ role: "super_admin" }],
  isAllowlistedAdmin: true,
  twoFactorEnabled: true,
  mfaSatisfied: true,
};

describe("P1 Admin Auth Allowlist, MFA & RBAC Guard", () => {
  it("fails closed when admin allowlist is empty and matches case-insensitively when configured", () => {
    const empty = new Set<string>();
    expect(isAllowlistedAdminEmail("convener@tce.edu", empty)).toBe(false);

    const allowlist = new Set(["convener@tce.edu", "coord@tce.edu"]);
    expect(isAllowlistedAdminEmail("  CONVENER@TCE.EDU ", allowlist)).toBe(true);
    expect(isAllowlistedAdminEmail("stranger@example.com", allowlist)).toBe(false);
    expect(isAllowlistedAdminEmail("", allowlist)).toBe(false);
  });

  it("blocks unauthenticated, non-staff, non-allowlisted, and non-MFA sessions", () => {
    expect(evaluateAdminAccess(null)).toMatchObject({ ok: false, status: 401, code: "UNAUTHENTICATED" });

    expect(
      evaluateAdminAccess({ ...baseAdmin, adminRoles: [] })
    ).toMatchObject({ ok: false, status: 403, code: "FORBIDDEN_ROLE" });

    expect(
      evaluateAdminAccess({ ...baseAdmin, isAllowlistedAdmin: false })
    ).toMatchObject({ ok: false, status: 403, code: "NOT_ALLOWLISTED" });

    expect(
      evaluateAdminAccess({ ...baseAdmin, twoFactorEnabled: false, mfaSatisfied: false })
    ).toMatchObject({ ok: false, status: 403, code: "MFA_REQUIRED" });

    // SSR console page can permit pending MFA setup screen ONLY for allowlisted staff
    expect(
      evaluateAdminAccess(
        { ...baseAdmin, twoFactorEnabled: false, mfaSatisfied: false },
        { allowPendingMfaSetup: true }
      )
    ).toMatchObject({ ok: true });

    expect(evaluateAdminAccess(baseAdmin)).toMatchObject({ ok: true });
  });

  it("enforces P1 canonical roles and coordinator category scoping", () => {
    const coord = [{ role: "coordinator", assignedCategorySlug: "music-and-dance" }];
    const judge = [{ role: "judge", assignedCategorySlug: "literary" }];
    const staff = [{ role: "registration_staff" }];

    expect(canAccessAdminDashboard(coord)).toBe(true);
    expect(canAccessAdminDashboard(judge)).toBe(true);
    expect(canAccessAdminDashboard(staff)).toBe(true);

    expect(canScanEvent(coord, "solo-singing", "music-and-dance")).toBe(true);
    expect(canScanEvent(coord, "clay-modeling", "fine-arts")).toBe(false);
    expect(resolveCoordinatorCategory(coord)).toBe("music-and-dance");

    expect(canEnterResults(judge)).toBe(true);
    expect(canPublishResults(judge)).toBe(false);
    expect(canPublishResults([{ role: "super_admin" }])).toBe(true);
    expect(canManageRoles(coord)).toBe(false);
    expect(canManageRoles([{ role: "super_admin" }])).toBe(true);

    const genericStaff = [{ role: "staff" }];
    expect(canAccessAdminDashboard(genericStaff)).toBe(true);
    expect(canScanEvent(genericStaff, "solo-singing")).toBe(true);
    expect(canManageRoles(genericStaff)).toBe(false);
  });
});
