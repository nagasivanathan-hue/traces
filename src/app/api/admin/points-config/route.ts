import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { asc } from "drizzle-orm";
import { z } from "zod";
import { isDatabaseConfigured } from "@/db";
import { withRlsContext } from "@/db/rls";
import * as schema from "@/db/schema";
import { requireAdminApiUser } from "@/lib/admin-guard";
import { recordAuditLog } from "@/lib/audit";
import { canAccessAdminDashboard, canPublishResults } from "@/lib/rbac";

const updatePointsConfigSchema = z.object({
  tiers: z
    .array(
      z.object({
        position: z.number().int().min(1).max(10),
        label: z.string().trim().min(1).max(80),
        points: z.number().int().min(0).max(500),
      })
    )
    .min(1)
    .max(10),
});

export async function GET() {
  const gate = await requireAdminApiUser({ permissionCheck: canAccessAdminDashboard });
  if ("response" in gate) return gate.response;
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "Database not configured." }, { status: 503 });
  }

  const rows = await withRlsContext({ role: "super_admin", userId: gate.user.id }, (tx) =>
    tx.select().from(schema.pointsConfig).orderBy(asc(schema.pointsConfig.position))
  );
  return NextResponse.json({ tiers: rows });
}

export async function PATCH(request: Request) {
  const gate = await requireAdminApiUser({ permissionCheck: canPublishResults });
  if ("response" in gate) return gate.response;
  const user = gate.user;
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "Database not configured." }, { status: 503 });
  }

  const body = await request.json().catch(() => null);
  const parsed = updatePointsConfigSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid points configuration payload." }, { status: 400 });
  }

  const { before, after } = await withRlsContext(
    { role: "super_admin", userId: user.id },
    async (tx) => {
      const prev = await tx
        .select()
        .from(schema.pointsConfig)
        .orderBy(asc(schema.pointsConfig.position));

      for (const tier of parsed.data.tiers) {
        await tx
          .insert(schema.pointsConfig)
          .values({
            position: tier.position,
            label: tier.label,
            points: tier.points,
            updatedAt: new Date(),
          })
          .onConflictDoUpdate({
            target: schema.pointsConfig.position,
            set: {
              label: tier.label,
              points: tier.points,
              updatedAt: new Date(),
            },
          });
      }

      const next = await tx
        .select()
        .from(schema.pointsConfig)
        .orderBy(asc(schema.pointsConfig.position));

      return { before: prev, after: next };
    }
  );

  await recordAuditLog({
    actorUserId: user.id,
    actorEmail: user.email,
    action: "points_config_updated",
    entity: "points_config",
    entityId: "tiers",
    before: { tiers: before },
    after: { tiers: after },
  });

  revalidatePath("/admin");
  return NextResponse.json({ tiers: after });
}
