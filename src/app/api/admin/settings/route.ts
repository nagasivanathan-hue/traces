import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb, isDatabaseConfigured } from "@/db";
import * as schema from "@/db/schema";
import { getSessionUser } from "@/lib/auth";
import { canManageEventsAndSchedule } from "@/lib/rbac";

const settingsSchema = z.object({
  transitionBufferMinutes: z.number().int().min(0).max(120),
  scoringEnabled: z.boolean(),
  pointsFirst: z.number().int().min(0).max(100),
  pointsSecond: z.number().int().min(0).max(100),
  pointsThird: z.number().int().min(0).max(100),
});

export async function PATCH(request: Request) {
  const user = await getSessionUser();
  if (!user || !canManageEventsAndSchedule(user.adminRoles)) {
    return NextResponse.json({ error: "Admin authorization required." }, { status: 403 });
  }
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "Database not configured." }, { status: 503 });
  }

  const json = await request.json().catch(() => null);
  const parsed = settingsSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid settings." }, { status: 400 });
  }

  const db = getDb();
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

  return NextResponse.json({ settings: updated });
}
