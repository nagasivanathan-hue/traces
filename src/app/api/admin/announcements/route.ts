import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb, isDatabaseConfigured } from "@/db";
import * as schema from "@/db/schema";
import { getSessionUser } from "@/lib/auth";
import { canManageEventsAndSchedule, canManageRoles } from "@/lib/rbac";

const announcementSchema = z.object({
  title: z.string().trim().min(3).max(160),
  body: z.string().trim().min(3).max(1000),
  severity: z.enum(["info", "important", "urgent"]).default("info"),
  targetAudience: z.enum(["all", "college", "event", "coordinators"]).default("all"),
  targetFilter: z.string().trim().max(160).optional(),
  published: z.boolean().default(true),
});

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user || !canManageEventsAndSchedule(user.adminRoles)) {
    return NextResponse.json({ error: "Admin authorization required." }, { status: 403 });
  }
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "Database not configured." }, { status: 503 });
  }

  const json = await request.json().catch(() => null);
  const parsed = announcementSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid announcement fields." }, { status: 400 });
  }

  const db = getDb();
  const id = `ann-${crypto.randomUUID().slice(0, 8)}`;
  const [created] = await db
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
    .returning();

  await db.insert(schema.auditLogs).values({
    userId: user.id,
    action: "announcement_created",
    affectedEntity: "announcements",
    affectedRecordId: id,
    detailsJson: parsed.data,
  });

  return NextResponse.json({ announcement: created }, { status: 201 });
}

const roleSchema = z.object({
  email: z.string().trim().email(),
  role: z.enum([
    "super_admin",
    "festival_admin",
    "event_coordinator",
    "registration_desk",
    "college_coordinator",
  ]),
  assignedEventSlug: z.string().trim().optional(),
  assignedCollegeName: z.string().trim().optional(),
});

export async function PUT(request: Request) {
  const user = await getSessionUser();
  if (!user || !canManageRoles(user.adminRoles)) {
    return NextResponse.json({ error: "Super Admin authorization required." }, { status: 403 });
  }
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "Database not configured." }, { status: 503 });
  }

  const json = await request.json().catch(() => null);
  const parsed = roleSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid role payload." }, { status: 400 });
  }

  const db = getDb();
  const [targetUser] = await db
    .select()
    .from(schema.users)
    .where(eq(schema.users.email, parsed.data.email.toLowerCase()));

  if (!targetUser) {
    return NextResponse.json({ error: "User must create an account first." }, { status: 404 });
  }

  const [roleRow] = await db
    .insert(schema.adminRoles)
    .values({
      userId: targetUser.id,
      role: parsed.data.role,
      assignedEventSlug: parsed.data.assignedEventSlug || null,
      assignedCollegeName: parsed.data.assignedCollegeName || null,
    })
    .returning();

  await db.insert(schema.auditLogs).values({
    userId: user.id,
    action: "role_assigned",
    affectedEntity: "admin_roles",
    affectedRecordId: String(roleRow?.id ?? targetUser.id),
    detailsJson: parsed.data,
  });

  return NextResponse.json({ role: roleRow }, { status: 201 });
}
