import { NextResponse } from "next/server";
import { asc, eq } from "drizzle-orm";
import { z } from "zod";
import { isDatabaseConfigured } from "@/db";
import { withRlsContext } from "@/db/rls";
import * as schema from "@/db/schema";
import { requireAdminApiUser } from "@/lib/admin-guard";
import { recordAuditLog } from "@/lib/audit";
import { canAccessAdminDashboard, canManageEventsAndSchedule } from "@/lib/rbac";

const patchCollegeSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("approve"),
    collegeId: z.number().int().positive(),
  }),
  z.object({
    action: z.literal("merge"),
    sourceCollegeId: z.number().int().positive(),
    targetCollegeId: z.number().int().positive(),
  }),
]);

export async function GET() {
  const gate = await requireAdminApiUser({ permissionCheck: canAccessAdminDashboard });
  if ("response" in gate) return gate.response;
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "Database not configured." }, { status: 503 });
  }

  const data = await withRlsContext(
    { role: "super_admin", userId: gate.user.id },
    async (tx) => {
      const [colleges, aliases] = await Promise.all([
        tx.select().from(schema.colleges).orderBy(asc(schema.colleges.name)),
        tx.select().from(schema.collegeAliases),
      ]);
      return { colleges, aliases };
    }
  );

  return NextResponse.json(data);
}

export async function PATCH(request: Request) {
  const gate = await requireAdminApiUser({ permissionCheck: canManageEventsAndSchedule });
  if ("response" in gate) return gate.response;
  const user = gate.user;

  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "Database not configured." }, { status: 503 });
  }

  const body = await request.json().catch(() => null);
  const parsed = patchCollegeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid college operation payload." }, { status: 400 });
  }

  if (parsed.data.action === "approve") {
    const collegeId = parsed.data.collegeId;
    const updated = await withRlsContext(
      { role: "super_admin", userId: user.id },
      async (tx) => {
        const [row] = await tx
          .update(schema.colleges)
          .set({ status: "approved", verified: true })
          .where(eq(schema.colleges.id, collegeId))
          .returning();
        return row ?? null;
      }
    );

    if (!updated) {
      return NextResponse.json({ error: "College not found." }, { status: 404 });
    }

    await recordAuditLog({
      actorUserId: user.id,
      actorEmail: user.email,
      action: "college_approved",
      entity: "colleges",
      entityId: String(updated.id),
      after: { name: updated.name, status: "approved" },
    });

    return NextResponse.json({ college: updated });
  }

  const { sourceCollegeId, targetCollegeId } = parsed.data;
  if (sourceCollegeId === targetCollegeId) {
    return NextResponse.json({ error: "Source and target colleges must differ." }, { status: 400 });
  }

  const merged = await withRlsContext(
    { role: "super_admin", userId: user.id },
    async (tx) => {
      const [source] = await tx
        .select()
        .from(schema.colleges)
        .where(eq(schema.colleges.id, sourceCollegeId))
        .limit(1);
      const [target] = await tx
        .select()
        .from(schema.colleges)
        .where(eq(schema.colleges.id, targetCollegeId))
        .limit(1);

      if (!source || !target) return null;

      await tx
        .insert(schema.collegeAliases)
        .values({
          collegeId: target.id,
          alias: source.canonicalName || source.name,
        })
        .onConflictDoNothing();

      await tx
        .update(schema.participants)
        .set({ collegeId: target.id, collegeName: target.name, updatedAt: new Date() })
        .where(eq(schema.participants.collegeId, source.id));

      await tx
        .update(schema.results)
        .set({ collegeId: target.id, college: target.name })
        .where(eq(schema.results.collegeId, source.id));

      await tx.delete(schema.colleges).where(eq(schema.colleges.id, source.id));

      return { source, target };
    }
  );

  if (!merged) {
    return NextResponse.json({ error: "Source or target college not found." }, { status: 404 });
  }

  await recordAuditLog({
    actorUserId: user.id,
    actorEmail: user.email,
    action: "college_merged",
    entity: "colleges",
    entityId: String(merged.target.id),
    before: { sourceCollegeId: merged.source.id, sourceName: merged.source.name },
    after: { targetCollegeId: merged.target.id, targetName: merged.target.name },
  });

  return NextResponse.json({ merged: true, target: merged.target });
}
