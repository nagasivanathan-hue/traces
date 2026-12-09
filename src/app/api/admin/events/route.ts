import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb, isDatabaseConfigured } from "@/db";
import * as schema from "@/db/schema";
import { requireAdminApiUser } from "@/lib/admin-guard";
import { recordAuditLog } from "@/lib/audit";
import { canManageEventsAndSchedule } from "@/lib/rbac";

const patchEventSchema = z.object({
  slug: z.string().trim().min(1),
  registrationStatus: z
    .enum([
      "upcoming",
      "registration_open",
      "registration_closed",
      "check_in_open",
      "event_ongoing",
      "completed",
      "results_published",
    ])
    .optional(),
  eventStatus: z
    .enum([
      "upcoming",
      "registration_open",
      "registration_closed",
      "check_in_open",
      "event_ongoing",
      "completed",
      "results_published",
    ])
    .optional(),
  venueName: z.string().trim().max(120).optional(),
  timeDisplay: z.string().trim().max(80).optional(),
  startIso: z.string().trim().max(40).optional(),
  endIso: z.string().trim().max(40).optional(),
  maxCapacity: z.number().int().positive().nullable().optional(),
});

export async function PATCH(request: Request) {
  const gate = await requireAdminApiUser({ permissionCheck: canManageEventsAndSchedule });
  if ("response" in gate) return gate.response;
  const user = gate.user;
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "Database not configured." }, { status: 503 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = patchEventSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Validation failed." }, { status: 400 });
  }

  const db = getDb();
  const [existing] = await db
    .select()
    .from(schema.events)
    .where(eq(schema.events.slug, parsed.data.slug));

  if (!existing) {
    return NextResponse.json({ error: "Event not found in database." }, { status: 404 });
  }

  const [updated] = await db
    .update(schema.events)
    .set({
      registrationStatus: parsed.data.registrationStatus ?? existing.registrationStatus,
      eventStatus: parsed.data.eventStatus ?? existing.eventStatus,
      venueName: parsed.data.venueName ?? existing.venueName,
      timeDisplay: parsed.data.timeDisplay ?? existing.timeDisplay,
      startIso: parsed.data.startIso ?? existing.startIso,
      endIso: parsed.data.endIso ?? existing.endIso,
      maxCapacity:
        parsed.data.maxCapacity !== undefined ? parsed.data.maxCapacity : existing.maxCapacity,
      updatedAt: new Date(),
    })
    .where(eq(schema.events.slug, existing.slug))
    .returning();

  // Keep schedule row synchronized if present
  await db
    .update(schema.schedules)
    .set({
      venueName: updated?.venueName ?? existing.venueName,
      timeDisplay: updated?.timeDisplay ?? existing.timeDisplay ?? "",
      startIso: updated?.startIso ?? existing.startIso ?? "",
      endIso: updated?.endIso ?? existing.endIso ?? "",
    })
    .where(eq(schema.schedules.eventSlug, existing.slug));

  await recordAuditLog({
    actorUserId: user.id,
    actorEmail: user.email,
    action: "event_updated",
    entity: "events",
    entityId: existing.slug,
    before: {
      registrationStatus: existing.registrationStatus,
      eventStatus: existing.eventStatus,
      venueName: existing.venueName,
      timeDisplay: existing.timeDisplay,
      maxCapacity: existing.maxCapacity,
    },
    after: parsed.data,
  });

  return NextResponse.json({ event: updated });
}
