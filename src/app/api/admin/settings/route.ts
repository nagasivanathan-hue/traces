import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb, isDatabaseConfigured } from "@/db";
import * as schema from "@/db/schema";
import { requireAdminApiUser } from "@/lib/admin-guard";
import { recordAuditLog } from "@/lib/audit";
import { canManageEventsAndSchedule } from "@/lib/rbac";

const settingsSchema = z.object({
  transitionBufferMinutes: z.number().int().min(0).max(120),
  scoringEnabled: z.boolean(),
  pointsFirst: z.number().int().min(0).max(100),
  pointsSecond: z.number().int().min(0).max(100),
  pointsThird: z.number().int().min(0).max(100),
});

export async function PATCH(request: Request) {
  const gate = await requireAdminApiUser({ permissionCheck: canManageEventsAndSchedule });
  if ("response" in gate) return gate.response;
  const user = gate.user;
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "Database not configured." }, { status: 503 });
  }

  const json = await request.json().catch(() => null);
  const parsed = settingsSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid settings." }, { status: 400 });
  }

  const db = getDb();
  const [before] = await db
    .select()
    .from(schema.festivalSettings)
    .where(eq(schema.festivalSettings.key, "default"));

  const [updated] = await db
    .insert(schema.festivalSettings)
    .values({
      key: "default",
      ...parsed.data,
      updatedByUserId: user.id,
      updatedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: schema.festivalSettings.key,
      set: {
        ...parsed.data,
        updatedByUserId: user.id,
        updatedAt: new Date(),
      },
    })
    .returning();

  // Also ensure existing rows match cleanly if key existed
  await db
    .update(schema.festivalSettings)
    .set({ ...parsed.data, updatedByUserId: user.id, updatedAt: new Date() })
    .where(eq(schema.festivalSettings.key, "default"));

  await recordAuditLog({
    actorUserId: user.id,
    actorEmail: user.email,
    action: "festival_settings_updated",
    entity: "festival_settings",
    entityId: "default",
    before: before
      ? {
          transitionBufferMinutes: before.transitionBufferMinutes,
          scoringEnabled: before.scoringEnabled,
          pointsFirst: before.pointsFirst,
          pointsSecond: before.pointsSecond,
          pointsThird: before.pointsThird,
        }
      : null,
    after: parsed.data,
  });

  return NextResponse.json({ settings: updated });
}
