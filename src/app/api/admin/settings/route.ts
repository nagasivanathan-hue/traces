import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { isDatabaseConfigured } from "@/db";
import { withRlsContext } from "@/db/rls";
import * as schema from "@/db/schema";
import { requireAdminApiUser } from "@/lib/admin-guard";
import { recordAuditLog } from "@/lib/audit";
import { canPublishResults, resolveAdminRlsContext } from "@/lib/rbac";

const settingsSchema = z.object({
  transitionBufferMinutes: z.number().int().min(0).max(120),
  scoringEnabled: z.boolean(),
  pointsFirst: z.number().int().min(0).max(100),
  pointsSecond: z.number().int().min(0).max(100),
  pointsThird: z.number().int().min(0).max(100),
});

export async function PATCH(request: Request) {
  const gate = await requireAdminApiUser({ permissionCheck: canPublishResults });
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

  const { before, updated } = await withRlsContext(
    resolveAdminRlsContext(user),
    async (tx) => {
      const [prev] = await tx
        .select()
        .from(schema.festivalSettings)
        .where(eq(schema.festivalSettings.key, "default"));

      const [row] = await tx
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

      return { before: prev, updated: row };
    }
  );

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
