import { revalidatePath, revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { asc, eq } from "drizzle-orm";
import { z } from "zod";
import { isDatabaseConfigured } from "@/db";
import { withRlsContext } from "@/db/rls";
import * as schema from "@/db/schema";
import { requireAdminApiUser } from "@/lib/admin-guard";
import { recordAuditLog } from "@/lib/audit";
import {
  canAccessAdminDashboard,
  canManageEventsAndSchedule,
  canPublishResults,
  resolveAdminRlsContext,
  resolveCoordinatorCategory,
} from "@/lib/rbac";

const lifecycleEnum = z.enum([
  "upcoming",
  "registration_open",
  "registration_closed",
  "check_in_open",
  "event_ongoing",
  "completed",
  "results_published",
]);

const createEventSchema = z.object({
  slug: z.string().trim().min(2).max(100),
  categorySlug: z.string().trim().min(2).max(80),
  title: z.string().trim().min(2).max(160),
  tagline: z.string().trim().max(240).optional().default(""),
  description: z.string().trim().min(4).max(2500),
  mode: z.enum(["solo", "team", "both"]).default("solo"),
  minTeamSize: z.number().int().min(1).max(30).default(1),
  maxTeamSize: z.number().int().min(1).max(30).default(1),
  day: z.number().int().min(1).max(2).default(1),
  venueName: z.string().trim().max(120).optional(),
  timeDisplay: z.string().trim().max(80).optional(),
  startIso: z.string().trim().max(40).optional(),
  endIso: z.string().trim().max(40).optional(),
  eligibility: z.string().trim().max(400).optional(),
  rules: z.array(z.string().trim().min(1)).optional().default([]),
  maxParticipants: z.number().int().positive().nullable().optional(),
  isPublished: z.boolean().optional().default(false),
});

const patchEventSchema = z.object({
  slug: z.string().trim().min(1),
  title: z.string().trim().min(2).max(160).optional(),
  registrationStatus: lifecycleEnum.optional(),
  eventStatus: lifecycleEnum.optional(),
  registrationOpen: z.boolean().optional(),
  isPublished: z.boolean().optional(),
  venueName: z.string().trim().max(120).optional(),
  timeDisplay: z.string().trim().max(80).optional(),
  startIso: z.string().trim().max(40).optional(),
  endIso: z.string().trim().max(40).optional(),
  eligibility: z.string().trim().max(400).optional(),
  rules: z.array(z.string().trim().min(1)).optional(),
  maxCapacity: z.number().int().positive().nullable().optional(),
  maxParticipants: z.number().int().positive().nullable().optional(),
  prizeFirst: z.number().int().nonnegative().nullable().optional(),
  prizeSecond: z.number().int().nonnegative().nullable().optional(),
  prizeThird: z.number().int().nonnegative().nullable().optional(),
  prizeNotes: z.string().trim().max(240).nullable().optional(),
  registrationClosesAt: z.string().trim().max(40).nullable().optional(),
});

function revalidatePublicEventViews() {
  revalidateTag("public-catalog", { expire: 0 });
  revalidatePath("/events");
  revalidatePath("/schedule");
  revalidatePath("/explore");
  revalidatePath("/");
}

export async function GET() {
  const gate = await requireAdminApiUser({ permissionCheck: canAccessAdminDashboard });
  if ("response" in gate) return gate.response;
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "Database not configured." }, { status: 503 });
  }

  const events = await withRlsContext(
    { role: "super_admin", userId: gate.user.id },
    (tx) =>
      tx
        .select()
        .from(schema.events)
        .orderBy(asc(schema.events.day), asc(schema.events.title))
  );

  return NextResponse.json({ events });
}

export async function POST(request: Request) {
  const gate = await requireAdminApiUser({ permissionCheck: canPublishResults });
  if ("response" in gate) return gate.response;
  const user = gate.user;
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "Database not configured." }, { status: 503 });
  }

  const body = await request.json().catch(() => null);
  const parsed = createEventSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid event fields." }, { status: 400 });
  }

  const d = parsed.data;
  const rlsCtx = resolveAdminRlsContext(user);
  const [created] = await withRlsContext(rlsCtx, (tx) =>
    tx
      .insert(schema.events)
      .values({
        slug: d.slug,
        categorySlug: d.categorySlug,
        title: d.title,
        tagline: d.tagline,
        description: d.description,
        mode: d.mode,
        minTeamSize: d.minTeamSize,
        maxTeamSize: d.maxTeamSize,
        day: d.day,
        venueName: d.venueName ?? null,
        timeDisplay: d.timeDisplay ?? null,
        startIso: d.startIso ?? null,
        endIso: d.endIso ?? null,
        startsAt: d.startIso ? new Date(d.startIso) : null,
        endsAt: d.endIso ? new Date(d.endIso) : null,
        eligibility: d.eligibility ?? null,
        rulesJson: d.rules,
        maxParticipants: d.maxParticipants ?? null,
        registrationOpen: d.isPublished,
        registrationStatus: d.isPublished ? "registration_open" : "upcoming",
        eventStatus: "upcoming",
        isPublished: d.isPublished,
      })
      .returning()
  );

  await recordAuditLog({
    actorUserId: user.id,
    actorEmail: user.email,
    action: d.isPublished ? "event_created" : "event_draft_created",
    entity: "events",
    entityId: d.slug,
    after: d,
  });

  if (d.isPublished) revalidatePublicEventViews();
  return NextResponse.json({ event: created }, { status: 201 });
}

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

  const rlsCtx = resolveAdminRlsContext(user);
  const coordCategory = resolveCoordinatorCategory(user.adminRoles);

  const txResult = await withRlsContext(rlsCtx, async (tx) => {
    const [existing] = await tx
      .select()
      .from(schema.events)
      .where(eq(schema.events.slug, parsed.data.slug));

    if (!existing) {
      return { status: "not_found" as const };
    }
    if (coordCategory && existing.categorySlug !== coordCategory) {
      return { status: "forbidden_category" as const };
    }

    const [updated] = await tx
      .update(schema.events)
      .set({
        title: parsed.data.title ?? existing.title,
        registrationStatus: parsed.data.registrationStatus ?? existing.registrationStatus,
        eventStatus: parsed.data.eventStatus ?? existing.eventStatus,
        registrationOpen:
          parsed.data.registrationOpen !== undefined
            ? parsed.data.registrationOpen
            : existing.registrationOpen,
        isPublished:
          parsed.data.isPublished !== undefined ? parsed.data.isPublished : existing.isPublished,
        venueName: parsed.data.venueName ?? existing.venueName,
        timeDisplay: parsed.data.timeDisplay ?? existing.timeDisplay,
        startIso: parsed.data.startIso ?? existing.startIso,
        endIso: parsed.data.endIso ?? existing.endIso,
        startsAt: parsed.data.startIso ? new Date(parsed.data.startIso) : existing.startsAt,
        endsAt: parsed.data.endIso ? new Date(parsed.data.endIso) : existing.endsAt,
        eligibility: parsed.data.eligibility ?? existing.eligibility,
        rulesJson: parsed.data.rules ?? existing.rulesJson,
        maxCapacity:
          parsed.data.maxCapacity !== undefined ? parsed.data.maxCapacity : existing.maxCapacity,
        maxParticipants:
          parsed.data.maxParticipants !== undefined
            ? parsed.data.maxParticipants
            : existing.maxParticipants,
        prizeFirst:
          parsed.data.prizeFirst !== undefined ? parsed.data.prizeFirst : existing.prizeFirst,
        prizeSecond:
          parsed.data.prizeSecond !== undefined ? parsed.data.prizeSecond : existing.prizeSecond,
        prizeThird:
          parsed.data.prizeThird !== undefined ? parsed.data.prizeThird : existing.prizeThird,
        prizeNotes:
          parsed.data.prizeNotes !== undefined ? parsed.data.prizeNotes : existing.prizeNotes,
        registrationClosesAt:
          parsed.data.registrationClosesAt !== undefined
            ? parsed.data.registrationClosesAt
              ? new Date(parsed.data.registrationClosesAt)
              : null
            : existing.registrationClosesAt,
        updatedAt: new Date(),
      })
      .where(eq(schema.events.slug, existing.slug))
      .returning();

    if (!updated) {
      return { status: "forbidden_category" as const };
    }

    // Keep schedule row synchronized if present
    await tx
      .update(schema.schedules)
      .set({
        venueName: updated.venueName ?? existing.venueName,
        timeDisplay: updated.timeDisplay ?? existing.timeDisplay ?? "",
        startIso: updated.startIso ?? existing.startIso ?? "",
        endIso: updated.endIso ?? existing.endIso ?? "",
      })
      .where(eq(schema.schedules.eventSlug, existing.slug));

    return { status: "ok" as const, existing, updated };
  });

  if (txResult.status === "not_found") {
    return NextResponse.json({ error: "Event not found in database." }, { status: 404 });
  }
  if (txResult.status === "forbidden_category") {
    return NextResponse.json(
      { error: "Coordinators may only update events in their assigned category." },
      { status: 403 }
    );
  }
  const { existing, updated } = txResult;

  await recordAuditLog({
    actorUserId: user.id,
    actorEmail: user.email,
    action: "event_updated",
    entity: "events",
    entityId: existing.slug,
    before: {
      registrationStatus: existing.registrationStatus,
      eventStatus: existing.eventStatus,
      registrationOpen: existing.registrationOpen,
      isPublished: existing.isPublished,
      venueName: existing.venueName,
      timeDisplay: existing.timeDisplay,
      maxParticipants: existing.maxParticipants,
    },
    after: parsed.data,
  });

  revalidatePublicEventViews();
  return NextResponse.json({ event: updated });
}

export async function DELETE(request: Request) {
  const gate = await requireAdminApiUser({ permissionCheck: canPublishResults });
  if ("response" in gate) return gate.response;
  const user = gate.user;
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "Database not configured." }, { status: 503 });
  }

  const slug = new URL(request.url).searchParams.get("slug")?.trim();
  if (!slug) {
    return NextResponse.json({ error: "slug query parameter required." }, { status: 400 });
  }

  const [removed] = await withRlsContext(resolveAdminRlsContext(user), (tx) =>
    tx
      .delete(schema.events)
      .where(eq(schema.events.slug, slug))
      .returning({ slug: schema.events.slug, title: schema.events.title })
  );

  if (!removed) {
    return NextResponse.json({ error: "Event not found." }, { status: 404 });
  }

  await recordAuditLog({
    actorUserId: user.id,
    actorEmail: user.email,
    action: "event_deleted",
    entity: "events",
    entityId: slug,
    before: removed,
  });

  revalidatePublicEventViews();
  return NextResponse.json({ deleted: true, slug });
}
