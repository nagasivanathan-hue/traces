import { revalidatePath, revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { asc, eq } from "drizzle-orm";
import { z } from "zod";
import { isDatabaseConfigured } from "@/db";
import { withRlsContext } from "@/db/rls";
import * as schema from "@/db/schema";
import { CLUB_NAMES } from "@/data/team";
import { requireAdminApiUser } from "@/lib/admin-guard";
import { recordAuditLog } from "@/lib/audit";
import { canAccessAdminDashboard, canManageEventsAndSchedule } from "@/lib/rbac";

const updateRepSchema = z.object({
  club: z.enum(CLUB_NAMES),
  name: z.string().trim().min(2).max(120),
  designation: z.string().trim().min(2).max(120),
  photoUrl: z
    .string()
    .trim()
    .max(500)
    .optional()
    .nullable()
    .transform((v) => (v && v.length > 0 ? v : null)),
  displayOrder: z.number().int().min(1).max(99).optional(),
  active: z.boolean().optional(),
});

export async function GET() {
  const gate = await requireAdminApiUser({ permissionCheck: canAccessAdminDashboard });
  if ("response" in gate) return gate.response;
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "Database not configured." }, { status: 503 });
  }

  const rows = await withRlsContext(
    { role: "super_admin", userId: gate.user.id },
    async (tx) =>
      tx
        .select()
        .from(schema.clubRepresentatives)
        .orderBy(asc(schema.clubRepresentatives.displayOrder), asc(schema.clubRepresentatives.club))
  );

  return NextResponse.json({ representatives: rows });
}

export async function PATCH(request: Request) {
  const gate = await requireAdminApiUser({ permissionCheck: canManageEventsAndSchedule });
  if ("response" in gate) return gate.response;
  const user = gate.user;

  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "Database not configured." }, { status: 503 });
  }

  const rawBody = await request.json().catch(() => null);
  const parsed = updateRepSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid club representative payload.", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const defaultOrder = CLUB_NAMES.indexOf(data.club) + 1;

  const saved = await withRlsContext(
    { role: "super_admin", userId: user.id },
    async (tx) => {
      const [existing] = await tx
        .select()
        .from(schema.clubRepresentatives)
        .where(eq(schema.clubRepresentatives.club, data.club))
        .limit(1);

      if (existing) {
        const [updated] = await tx
          .update(schema.clubRepresentatives)
          .set({
            name: data.name,
            designation: data.designation,
            photoUrl: data.photoUrl ?? null,
            displayOrder: data.displayOrder ?? existing.displayOrder,
            active: data.active ?? existing.active,
            updatedAt: new Date(),
          })
          .where(eq(schema.clubRepresentatives.id, existing.id))
          .returning();
        return updated;
      }

      const [inserted] = await tx
        .insert(schema.clubRepresentatives)
        .values({
          club: data.club,
          name: data.name,
          designation: data.designation,
          photoUrl: data.photoUrl ?? null,
          displayOrder: data.displayOrder ?? (defaultOrder > 0 ? defaultOrder : 1),
          active: data.active ?? true,
        })
        .returning();
      return inserted;
    }
  );

  await recordAuditLog({
    actorUserId: user.id,
    actorEmail: user.email,
    action: "club_rep_update",
    entity: "club_representatives",
    entityId: data.club,
    after: { name: data.name, designation: data.designation },
  });

  revalidateTag("public-catalog", { expire: 0 });
  revalidatePath("/team");

  return NextResponse.json({ representative: saved });
}
