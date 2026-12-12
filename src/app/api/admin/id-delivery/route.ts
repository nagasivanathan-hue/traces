import { NextResponse } from "next/server";
import { asc } from "drizzle-orm";
import { isDatabaseConfigured } from "@/db";
import { withRlsContext } from "@/db/rls";
import * as schema from "@/db/schema";
import { requireAdminApiUser } from "@/lib/admin-guard";
import { recordAuditLog } from "@/lib/audit";
import { canAccessAdminDashboard } from "@/lib/rbac";

function escapeCsvCell(value: string | number | null | undefined): string {
  const s = value == null ? "" : String(value);
  if (/[",\r\n]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export async function GET() {
  const gate = await requireAdminApiUser({ permissionCheck: canAccessAdminDashboard });
  if ("response" in gate) return gate.response;
  const user = gate.user;

  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "Database not configured." }, { status: 503 });
  }

  const rows = await withRlsContext(
    { role: "super_admin", userId: user.id },
    async (tx) => {
      const [participants, regs] = await Promise.all([
        tx.select().from(schema.participants).orderBy(asc(schema.participants.id)),
        tx.select().from(schema.registrations),
      ]);
      const regByParticipant = new Map(regs.map((r) => [r.leaderParticipantId, r]));
      return participants.map((p) => {
        const reg = regByParticipant.get(p.id);
        return {
          publicId: p.publicId || p.participantCode,
          fullName: p.fullName,
          mobile: p.phone,
          collegeName: p.collegeName,
          entitlement: p.entitlement,
          source: p.source,
          eventsCount: reg?.selectedEventSlugs.length ?? 0,
          paymentStatus: reg?.status ?? "pending",
          amountInr: reg?.totalFeeInr ?? 531,
        };
      });
    }
  );

  await recordAuditLog({
    actorUserId: user.id,
    actorEmail: user.email,
    action: "export_id_delivery_list",
    entity: "participants",
    after: { exportedRows: rows.length },
  });

  const header = [
    "public_id",
    "full_name",
    "mobile",
    "college_name",
    "entitlement",
    "source",
    "events_count",
    "payment_status",
    "amount_inr",
  ].join(",");

  const bodyLines = rows.map((r) =>
    [
      escapeCsvCell(r.publicId),
      escapeCsvCell(r.fullName),
      escapeCsvCell(r.mobile),
      escapeCsvCell(r.collegeName),
      escapeCsvCell(r.entitlement),
      escapeCsvCell(r.source),
      escapeCsvCell(r.eventsCount),
      escapeCsvCell(r.paymentStatus),
      escapeCsvCell(r.amountInr),
    ].join(",")
  );

  return new NextResponse([header, ...bodyLines].join("\r\n"), {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="traces-27-id-delivery-list.csv"',
      "Cache-Control": "no-store",
      "X-Robots-Tag": "noindex, nofollow, noarchive",
    },
  });
}
