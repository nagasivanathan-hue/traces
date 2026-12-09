export type StaffRole =
  | "super_admin"
  | "festival_admin"
  | "event_coordinator"
  | "registration_desk"
  | "college_coordinator";

export interface RoleAssignment {
  role: string;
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
    "festival_admin",
    "event_coordinator",
    "registration_desk",
  ]);
}

export function canScanEvent(
  assignments: RoleAssignment[] | undefined,
  eventSlug?: string
): boolean {
  if (!assignments) return false;
  if (hasAnyRole(assignments, ["super_admin", "festival_admin", "registration_desk"])) {
    return true;
  }
  return assignments.some(
    (a) =>
      a.role === "event_coordinator" &&
      (!a.assignedEventSlug || !eventSlug || a.assignedEventSlug === eventSlug)
  );
}

export function canManageEventsAndSchedule(assignments?: RoleAssignment[]): boolean {
  return hasAnyRole(assignments, ["super_admin", "festival_admin"]);
}

export function canPublishResults(assignments?: RoleAssignment[]): boolean {
  return hasAnyRole(assignments, ["super_admin", "festival_admin"]);
}

export function canEnterResults(assignments?: RoleAssignment[]): boolean {
  return hasAnyRole(assignments, ["super_admin", "festival_admin", "event_coordinator"]);
}

export function canManageRoles(assignments?: RoleAssignment[]): boolean {
  return hasAnyRole(assignments, ["super_admin"]);
}

export function resolveCoordinatorCollege(
  assignments?: RoleAssignment[]
): string | null {
  if (!assignments) return null;
  const match = assignments.find((a) => a.role === "college_coordinator");
  return match?.assignedCollegeName ?? null;
}
