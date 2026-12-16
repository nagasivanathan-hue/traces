import { revalidatePath, revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { asc, eq } from "drizzle-orm";
import { z } from "zod";
import { isDatabaseConfigured } from "@/db";
import { withRlsContext } from "@/db/rls";
import * as schema from "@/db/schema";
import { requireAdminApiUser } from "@/lib/admin-guard";
import { recordAuditLog } from "@/lib/audit";
import { canAccessAdminDashboard, canManageEventsAndSchedule } from "@/lib/rbac";
import { parseCsvText } from "@/lib/registrations/legacy-import";

const createCollegesSchema = z.discriminatedUnion("mode", [
  z.object({
    mode: z.literal("single"),
    name: z.string().trim().min(2).max(200),
    city: z.string().trim().max(120).optional().default(""),
    state: z.string().trim().max(120).optional().default("Tamil Nadu"),
    code: z.string().trim().max(40).optional().default(""),
  }),
  z.object({
    mode: z.literal("csv"),
    csvText: z.string().min(3).max(500_000),
  }),
]);

const patchCollegeSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("approve"),
    collegeId: z.number().int().positive(),
  }),
  z.object({
    action: z.literal("toggle_active"),
    collegeId: z.number().int().positive(),
    active: z.boolean(),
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

export async function POST(request: Request) {
  const gate = await requireAdminApiUser({ permissionCheck: canManageEventsAndSchedule });
  if ("response" in gate) return gate.response;
  const user = gate.user;

  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "Database not configured." }, { status: 503 });
  }

  const body = await request.json().catch(() => null);
  const parsed = createCollegesSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid college import payload." }, { status: 400 });
  }

  const entries: Array<{ name: string; city: string | null; state: string; code: string | null }> =
    [];
  if (parsed.data.mode === "single") {
    entries.push({
      name: parsed.data.name,
      city: parsed.data.city || null,
      state: parsed.data.state || "Tamil Nadu",
      code: parsed.data.code || null,
    });
  } else {
    const table = parseCsvText(parsed.data.csvText);
    if (table.length === 0) {
      return NextResponse.json({ error: "Empty CSV." }, { status: 400 });
    }
    const headers = table[0]!.map((h) => h.trim().toLowerCase());
    const hasHeader = headers.includes("name") || headers.includes("college");
    const startRow = hasHeader ? 1 : 0;
    const nameIdx = hasHeader
      ? headers.indexOf("name") !== -1
        ? headers.indexOf("name")
        : headers.indexOf("college")
      : 0;
    const cityIdx = hasHeader ? headers.indexOf("city") : 1;
    const stateIdx = hasHeader ? headers.indexOf("state") : 2;
    const codeIdx = hasHeader ? headers.indexOf("code") : 3;

    for (let r = startRow; r < table.length; r += 1) {
      const row = table[r]!;
      const name = row[nameIdx]?.trim();
      if (!name || name.length < 2) continue;
      entries.push({
        name,
        city: cityIdx >= 0 ? row[cityIdx]?.trim() || null : null,
        state: (stateIdx >= 0 ? row[stateIdx]?.trim() : "") || "Tamil Nadu",
        code: codeIdx >= 0 ? row[codeIdx]?.trim() || null : null,
      });
    }
  }

  if (entries.length === 0) {
    return NextResponse.json({ error: "No valid colleges found." }, { status: 400 });
  }

  const inserted = await withRlsContext(
    { role: "super_admin", userId: user.id },
    async (tx) => {
      let count = 0;
      for (const entry of entries) {
        const res = await tx
          .insert(schema.colleges)
          .values({
            name: entry.name,
            canonicalName: entry.name,
            city: entry.city,
            state: entry.state,
            code: entry.code,
            status: "approved",
            active: true,
            verified: true,
          })
          .onConflictDoUpdate({
            target: schema.colleges.canonicalName,
            set: {
              name: entry.name,
              city: entry.city,
              state: entry.state,
              code: entry.code,
              status: "approved",
              active: true,
              verified: true,
            },
          })
          .returning({ id: schema.colleges.id });
        if (res.length > 0) count += 1;
      }
      return count;
    }
  );

  await recordAuditLog({
    actorUserId: user.id,
    actorEmail: user.email,
    action: "colleges_imported",
    entity: "colleges",
    after: { count: inserted },
  });

  revalidateTag("public-catalog", { expire: 0 });
  revalidatePath("/register");
  return NextResponse.json({ importedCount: inserted }, { status: 201 });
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
          .set({ status: "approved", active: true, verified: true })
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

    revalidateTag("public-catalog", { expire: 0 });
    revalidatePath("/register");
    return NextResponse.json({ college: updated });
  }

  if (parsed.data.action === "toggle_active") {
    const { collegeId, active } = parsed.data;
    const updated = await withRlsContext(
      { role: "super_admin", userId: user.id },
      async (tx) => {
        const [row] = await tx
          .update(schema.colleges)
          .set({ active })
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
      action: active ? "college_activated" : "college_deactivated",
      entity: "colleges",
      entityId: String(updated.id),
      after: { name: updated.name, active },
    });
    revalidateTag("public-catalog", { expire: 0 });
    revalidatePath("/register");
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
