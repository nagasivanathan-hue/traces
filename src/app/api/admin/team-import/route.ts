import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { asc, eq } from "drizzle-orm";
import { z } from "zod";
import { isDatabaseConfigured } from "@/db";
import { withRlsContext } from "@/db/rls";
import * as schema from "@/db/schema";
import { requireAdminApiUser } from "@/lib/admin-guard";
import { recordAuditLog } from "@/lib/audit";
import { canManageEventsAndSchedule } from "@/lib/rbac";
import { parseStaffCsvWithWhitelist } from "@/lib/team-import";

const importStaffSchema = z.object({
  csvText: z.string().min(5).max(500_000),
  mapping: z.object({
    name: z.string().min(1),
    designation: z.string().min(1),
    department: z.string().optional(),
    photoUrl: z.string().optional(),
    contactConsent: z.string().optional(),
  }),
});

const publishStaffSchema = z.object({
  id: z.number().int().positive(),
  isPublic: z.boolean(),
});

export async function GET() {
  const gate = await requireAdminApiUser({ permissionCheck: canManageEventsAndSchedule });
  if ("response" in gate) return gate.response;
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "Database not configured." }, { status: 503 });
  }

  const rows = await withRlsContext(
    { role: "super_admin", userId: gate.user.id },
    (tx) =>
      tx
        .select()
        .from(schema.teamProfiles)
        .orderBy(asc(schema.teamProfiles.displayOrder), asc(schema.teamProfiles.id))
  );
  return NextResponse.json({ teamProfiles: rows });
}

export async function POST(request: Request) {
  const gate = await requireAdminApiUser({ permissionCheck: canManageEventsAndSchedule });
  if ("response" in gate) return gate.response;
  const user = gate.user;
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "Database not configured." }, { status: 503 });
  }

  const body = await request.json().catch(() => null);
  const parsed = importStaffSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid Google Form 5 CSV import payload." }, { status: 400 });
  }

  const drafts = parseStaffCsvWithWhitelist(parsed.data.csvText, parsed.data.mapping);
  if (drafts.length === 0) {
    return NextResponse.json({ error: "No valid staff entries found in CSV." }, { status: 400 });
  }

  const inserted = await withRlsContext(
    { role: "super_admin", userId: user.id },
    async (tx) => {
      const out = [];
      for (let i = 0; i < drafts.length; i += 1) {
        const d = drafts[i]!;
        const [row] = await tx
          .insert(schema.teamProfiles)
          .values({
            name: d.name,
            designation: d.designation,
            department: d.department,
            photoUrl: d.photoUrl,
            displayOrder: i,
            section: "staff",
            isPublic: false, // Strictly staged until admin reviews and publishes
          })
          .returning();
        if (row) out.push(row);
      }
      return out;
    }
  );

  await recordAuditLog({
    actorUserId: user.id,
    actorEmail: user.email,
    action: "staff_coordinators_staged",
    entity: "team_profiles",
    after: { count: inserted.length, names: inserted.map((r) => r.name) },
  });

  return NextResponse.json({ stagedCount: inserted.length, drafts: inserted }, { status: 201 });
}

export async function PATCH(request: Request) {
  const gate = await requireAdminApiUser({ permissionCheck: canManageEventsAndSchedule });
  if ("response" in gate) return gate.response;
  const user = gate.user;
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "Database not configured." }, { status: 503 });
  }

  const body = await request.json().catch(() => null);
  const parsed = publishStaffSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid staff publish payload." }, { status: 400 });
  }

  const updated = await withRlsContext(
    { role: "super_admin", userId: user.id },
    async (tx) => {
      const [row] = await tx
        .update(schema.teamProfiles)
        .set({ isPublic: parsed.data.isPublic })
        .where(eq(schema.teamProfiles.id, parsed.data.id))
        .returning();
      return row ?? null;
    }
  );

  if (!updated) {
    return NextResponse.json({ error: "Team profile not found." }, { status: 404 });
  }

  await recordAuditLog({
    actorUserId: user.id,
    actorEmail: user.email,
    action: parsed.data.isPublic ? "staff_coordinator_published" : "staff_coordinator_hidden",
    entity: "team_profiles",
    entityId: String(updated.id),
    after: { name: updated.name, isPublic: updated.isPublic },
  });

  revalidatePath("/team");
  return NextResponse.json({ profile: updated });
}
