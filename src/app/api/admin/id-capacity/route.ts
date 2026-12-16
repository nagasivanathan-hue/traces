import { NextResponse } from "next/server";
import { isDatabaseConfigured } from "@/db";
import { withRlsContext } from "@/db/rls";
import { requireAdminApiUser } from "@/lib/admin-guard";
import { getRegistrationIdCapacityReport } from "@/lib/participant-id";
import { canAccessAdminDashboard } from "@/lib/rbac";
import { NO_STORE_ADMIN_HEADERS } from "@/lib/security/admin-request";

export async function GET() {
  const gate = await requireAdminApiUser({ permissionCheck: canAccessAdminDashboard });
  if ("response" in gate) return gate.response;

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "Database not configured." },
      { status: 503, headers: NO_STORE_ADMIN_HEADERS }
    );
  }

  const report = await withRlsContext(
    { role: "super_admin", userId: gate.user.id },
    (tx) => getRegistrationIdCapacityReport(tx)
  );

  return NextResponse.json(report, { headers: NO_STORE_ADMIN_HEADERS });
}
