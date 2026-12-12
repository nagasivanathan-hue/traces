import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { isDatabaseConfigured } from "@/db";
import { withRlsContext } from "@/db/rls";
import * as schema from "@/db/schema";
import { requireAdminApiUser } from "@/lib/admin-guard";
import { canScanEvent } from "@/lib/rbac";
import type { ScannerRosterEntry } from "@/lib/scanner-offline";

export async function GET() {
  const gate = await requireAdminApiUser({ permissionCheck: (roles) => canScanEvent(roles) });
  if ("response" in gate) return gate.response;
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "Database not configured." }, { status: 503 });
  }

  const entries = await withRlsContext(
    { role: "super_admin", userId: gate.user.id },
    async (tx): Promise<ScannerRosterEntry[]> => {
      const [parts, regs, evRegs, atts] = await Promise.all([
        tx
          .select({
            id: schema.participants.id,
            participantCode: schema.participants.participantCode,
            publicId: schema.participants.publicId,
            fullName: schema.participants.fullName,
            collegeName: schema.participants.collegeName,
          })
          .from(schema.participants)
          .orderBy(desc(schema.participants.id)),
        tx
          .select({
            leaderParticipantId: schema.registrations.leaderParticipantId,
            selectedEventSlugs: schema.registrations.selectedEventSlugs,
            status: schema.registrations.status,
          })
          .from(schema.registrations),
        tx
          .select({
            participantId: schema.eventRegistrations.participantId,
            eventSlug: schema.eventRegistrations.eventSlug,
          })
          .from(schema.eventRegistrations),
        tx
          .select({
            participantId: schema.attendance.participantId,
            checkType: schema.attendance.checkType,
            eventSlug: schema.attendance.eventSlug,
          })
          .from(schema.attendance)
          .where(eq(schema.attendance.status, "present")),
      ]);

      const slugsByParticipant = new Map<number, Set<string>>();
      for (const r of regs) {
        if (r.status === "cancelled" || r.status === "rejected") continue;
        const set = slugsByParticipant.get(r.leaderParticipantId) ?? new Set<string>();
        for (const s of r.selectedEventSlugs) set.add(s);
        slugsByParticipant.set(r.leaderParticipantId, set);
      }
      for (const er of evRegs) {
        const set = slugsByParticipant.get(er.participantId) ?? new Set<string>();
        set.add(er.eventSlug);
        slugsByParticipant.set(er.participantId, set);
      }

      const checkedByParticipant = new Map<number, Set<string>>();
      for (const att of atts) {
        if (att.participantId == null) continue;
        const set = checkedByParticipant.get(att.participantId) ?? new Set<string>();
        set.add(`${att.checkType}:${att.eventSlug ?? "gate"}`);
        checkedByParticipant.set(att.participantId, set);
      }

      return parts.map((p) => ({
        participantId: p.id,
        participantCode: p.participantCode,
        publicId: p.publicId ?? null,
        fullName: p.fullName,
        collegeName: p.collegeName,
        selectedEventSlugs: Array.from(slugsByParticipant.get(p.id) ?? []),
        checkedInKeys: Array.from(checkedByParticipant.get(p.id) ?? []),
      }));
    }
  );

  return NextResponse.json(
    {
      syncedAtIso: new Date().toISOString(),
      count: entries.length,
      entries,
    },
    {
      headers: {
        "Cache-Control": "no-store",
      },
    }
  );
}
