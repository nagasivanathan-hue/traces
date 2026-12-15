export type StaffRole =
  | "super_admin"
  | "staff"
  | "coordinator"
  | "registration_staff"
  | "judge"
  | "festival_admin"
  | "event_coordinator"
  | "registration_desk"
  | "college_coordinator";

export interface RoleAssignment {
  role: string;
  assignedCategorySlug?: string | null;
  assignedClub?: string | null;
  assignedEventSlug?: string | null;
  assignedCollegeName?: string | null;
}

export function hasAnyRole(
  assignments: RoleAssignment[] | undefined,
  allowed: StaffRole[]
): boolean {
  if (!assignments || assignments.length === 0) return false;
  return assignments.some((a) => allowed.includes(a.role as StaffRole));
}

export function canAccessAdminDashboard(assignments?: RoleAssignment[]): boolean {
  return hasAnyRole(assignments, [
    "super_admin",
    "staff",
    "coordinator",
    "registration_staff",
    "judge",
    "festival_admin",
    "event_coordinator",
    "registration_desk",
  ]);
}

export function canScanEvent(
  assignments: RoleAssignment[] | undefined,
  eventSlug?: string,
  eventCategorySlug?: string
): boolean {
  if (!assignments) return false;
  if (
    hasAnyRole(assignments, [
      "super_admin",
      "staff",
      "festival_admin",
      "registration_staff",
      "registration_desk",
    ])
  ) {
    return true;
  }
  return assignments.some((a) => {
    if (a.role !== "coordinator" && a.role !== "event_coordinator") return false;
    const eventMatches = !a.assignedEventSlug || !eventSlug || a.assignedEventSlug === eventSlug;
    const categoryMatches =
      !a.assignedCategorySlug || !eventCategorySlug || a.assignedCategorySlug === eventCategorySlug;
    return eventMatches && categoryMatches;
  });
}

export function canManageEventsAndSchedule(assignments?: RoleAssignment[]): boolean {
  return hasAnyRole(assignments, ["super_admin", "festival_admin", "coordinator"]);
}

export function canPublishResults(assignments?: RoleAssignment[]): boolean {
  return hasAnyRole(assignments, ["super_admin", "festival_admin"]);
}

export function canEnterResults(assignments?: RoleAssignment[]): boolean {
  return hasAnyRole(assignments, [
    "super_admin",
    "festival_admin",
    "coordinator",
    "event_coordinator",
    "judge",
  ]);
}

export function canManageRoles(assignments?: RoleAssignment[]): boolean {
  return hasAnyRole(assignments, ["super_admin"]);
}

export function resolveCoordinatorCategory(assignments?: RoleAssignment[]): string | null {
  if (!assignments) return null;
  const match = assignments.find(
    (a) => (a.role === "coordinator" || a.role === "event_coordinator") && a.assignedCategorySlug
  );
  return match?.assignedCategorySlug ?? null;
}

export function resolveCoordinatorCollege(assignments?: RoleAssignment[]): string | null {
  if (!assignments) return null;
  const match = assignments.find((a) => a.role === "college_coordinator");
  return match?.assignedCollegeName ?? null;
}

export type AdminRlsActorRole =
  | "super_admin"
  | "staff"
  | "festival_admin"
  | "coordinator"
  | "event_coordinator"
  | "registration_staff"
  | "registration_desk"
  | "judge";

export function resolveAdminRlsContext(user: {
  id: string;
  adminRoles?: RoleAssignment[];
}): { role: AdminRlsActorRole; userId: string; categorySlug: string | null } {
  const roles = user.adminRoles ?? [];
  const priority: AdminRlsActorRole[] = [
    "super_admin",
    "festival_admin",
    "staff",
    "coordinator",
    "event_coordinator",
    "registration_staff",
    "registration_desk",
    "judge",
  ];
  const matchedRole =
    priority.find((r) => roles.some((a) => a.role === r)) ?? "coordinator";

  return {
    role: matchedRole,
    userId: user.id,
    categorySlug: resolveCoordinatorCategory(roles),
  };
}
