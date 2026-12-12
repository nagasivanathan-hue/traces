import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { isDatabaseConfigured } from "@/db";
import { withRlsContext } from "@/db/rls";
import * as schema from "@/db/schema";
import { requireAdminApiUser } from "@/lib/admin-guard";
import { recordAuditLog } from "@/lib/audit";
import { canManageRoles, canPublishResults, resolveAdminRlsContext } from "@/lib/rbac";

const announcementSchema = z.object({
  title: z.string().trim().min(3).max(160),
  body: z.string().trim().min(3).max(1000),
  severity: z.enum(["info", "important", "urgent"]).default("info"),
  targetAudience: z.enum(["all", "college", "event", "coordinators"]).default("all"),
  targetFilter: z.string().trim().max(160).optional(),
  published: z.boolean().default(true),
});

export async function POST(request: Request) {
  const gate = await requireAdminApiUser({ permissionCheck: canPublishResults });
  if ("response" in gate) return gate.response;
  const user = gate.user;
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "Database not configured." }, { status: 503 });
  }

  const json = await request.json().catch(() => null);
  const parsed = announcementSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid announcement fields." }, { status: 400 });
  }

  const id = `ann-${crypto.randomUUID().slice(0, 8)}`;
  const [created] = await withRlsContext(resolveAdminRlsContext(user), (tx) =>
    tx
      .insert(schema.announcements)
      .values({
        id,
        title: parsed.data.title,
        body: parsed.data.body,
        severity: parsed.data.severity,
        targetAudience: parsed.data.targetAudience,
        targetFilter: parsed.data.targetFilter || null,
        published: parsed.data.published,
        publishedAt: parsed.data.published ? new Date() : null,
      })
      .returning()
  );

  await recordAuditLog({
    actorUserId: user.id,
    actorEmail: user.email,
    action: "announcement_created",
    entity: "announcements",
    entityId: id,
    after: parsed.data,
  });

  return NextResponse.json({ announcement: created }, { status: 201 });
}

const roleSchema = z.object({
  email: z.string().trim().email(),
  role: z.enum([
    "super_admin",
    "coordinator",
    "registration_staff",
    "judge",
    "festival_admin",
    "event_coordinator",
    "registration_desk",
    "college_coordinator",
  ]),
  assignedCategorySlug: z.string().trim().optional(),
  assignedEventSlug: z.string().trim().optional(),
  assignedCollegeName: z.string().trim().optional(),
});

export async function PUT(request: Request) {
  const gate = await requireAdminApiUser({ permissionCheck: canManageRoles });
  if ("response" in gate) return gate.response;
  const user = gate.user;
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "Database not configured." }, { status: 503 });
  }

  const json = await request.json().catch(() => null);
  const parsed = roleSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid role payload." }, { status: 400 });
  }

  const outcome = await withRlsContext(resolveAdminRlsContext(user), async (tx) => {
    const [targetUser] = await tx
      .select()
      .from(schema.users)
      .where(eq(schema.users.email, parsed.data.email.toLowerCase()));

    if (!targetUser) {
      return null;
    }

    const [roleRow] = await tx
      .insert(schema.adminRoles)
      .values({
        userId: targetUser.id,
        role: parsed.data.role,
        assignedEventSlug: parsed.data.assignedEventSlug || null,
        assignedCollegeName: parsed.data.assignedCollegeName || null,
      })
      .returning();

    await tx
      .insert(schema.adminUsers)
      .values({
        userId: targetUser.id,
        email: targetUser.email.toLowerCase(),
        role: parsed.data.role,
        assignedCategorySlug: parsed.data.assignedCategorySlug || null,
        assignedEventSlug: parsed.data.assignedEventSlug || null,
        active: true,
        mfaEnforced: true,
        grantedByUserId: user.id,
      })
      .onConflictDoUpdate({
        target: schema.adminUsers.userId,
        set: {
          role: parsed.data.role,
          assignedCategorySlug: parsed.data.assignedCategorySlug || null,
          assignedEventSlug: parsed.data.assignedEventSlug || null,
          active: true,
          grantedByUserId: user.id,
          updatedAt: new Date(),
        },
      });

    return { targetUser, roleRow };
  });

  if (!outcome) {
    return NextResponse.json({ error: "User must create an account first." }, { status: 404 });
  }
  const { targetUser, roleRow } = outcome;

  await recordAuditLog({
    actorUserId: user.id,
    actorEmail: user.email,
    action: "role_assigned",
    entity: "admin_users",
    entityId: String(roleRow?.id ?? targetUser.id),
    after: parsed.data,
  });

  return NextResponse.json({ role: roleRow }, { status: 201 });
}
