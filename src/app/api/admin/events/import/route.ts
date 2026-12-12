import fs from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";
import { z } from "zod";
import { isDatabaseConfigured } from "@/db";
import { withRlsContext } from "@/db/rls";
import * as schema from "@/db/schema";
import { requireAdminApiUser } from "@/lib/admin-guard";
import { recordAuditLog } from "@/lib/audit";
import { parseCsvText } from "@/lib/registrations/legacy-import";
import { canManageEventsAndSchedule } from "@/lib/rbac";

const eventDraftItemSchema = z.object({
  slug: z.string().trim().min(2).max(100),
  categorySlug: z.string().trim().min(2).max(80),
  title: z.string().trim().min(2).max(160),
  tagline: z.string().trim().max(240).optional().default(""),
  description: z.string().trim().min(4).max(2000),
  mode: z.enum(["solo", "team", "both"]).default("solo"),
  minTeamSize: z.number().int().min(1).max(30).default(1),
  maxTeamSize: z.number().int().min(1).max(30).default(1),
  day: z.number().int().min(1).max(2).default(1),
  venueName: z.string().trim().max(120).optional(),
  timeDisplay: z.string().trim().max(80).optional(),
  eligibility: z.string().trim().max(400).optional(),
  rules: z.array(z.string().trim().min(1)).optional().default([]),
  maxParticipants: z.number().int().positive().nullable().optional(),
});

const importEventsSchema = z.discriminatedUnion("mode", [
  z.object({
    mode: z.literal("json"),
    events: z.array(eventDraftItemSchema).min(1).max(100),
  }),
  z.object({
    mode: z.literal("csv"),
    csvText: z.string().min(5).max(500_000),
  }),
  z.object({
    mode: z.literal("rulebook_draft"),
  }),
]);

export async function POST(request: Request) {
  const gate = await requireAdminApiUser({ permissionCheck: canManageEventsAndSchedule });
  if ("response" in gate) return gate.response;
  const user = gate.user;

  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "Database not configured." }, { status: 503 });
  }

  const body = await request.json().catch(() => null);
  const parsed = importEventsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid event import request." }, { status: 400 });
  }

  if (parsed.data.mode === "rulebook_draft") {
    const rulebookPath = path.join(process.cwd(), "data", "rulebook.pdf");
    if (!fs.existsSync(rulebookPath)) {
      return NextResponse.json(
        {
          error:
            "data/rulebook.pdf does not exist yet. Upload a CSV/JSON event list or add /data/rulebook.pdf to stage drafts.",
          code: "RULEBOOK_MISSING",
        },
        { status: 404 }
      );
    }
    return NextResponse.json(
      {
        error:
          "Combined rulebook PDF detected; supply structured CSV/JSON rows to stage unreviewed drafts with is_published=false.",
        code: "MANUAL_STRUCTURED_EXTRACT_REQUIRED",
      },
      { status: 422 }
    );
  }

  let draftsToStage: Array<z.infer<typeof eventDraftItemSchema>> = [];
  if (parsed.data.mode === "json") {
    draftsToStage = parsed.data.events;
  } else {
    const table = parseCsvText(parsed.data.csvText);
    if (table.length < 2) {
      return NextResponse.json({ error: "CSV must include header + at least one event row." }, { status: 400 });
    }
    const headers = table[0]!.map((h) => h.toLowerCase());
    const idx = (k: string) => headers.indexOf(k);
    for (let r = 1; r < table.length; r += 1) {
      const row = table[r]!;
      const item = eventDraftItemSchema.safeParse({
        slug: row[idx("slug")] ?? "",
        categorySlug: row[idx("categoryslug")] ?? row[idx("category_slug")] ?? "other",
        title: row[idx("title")] ?? "",
        tagline: row[idx("tagline")] ?? "",
        description: row[idx("description")] ?? "Staged event draft awaiting organizer review.",
        mode: row[idx("mode")] || "solo",
        minTeamSize: Number(row[idx("minteamsize")] || 1),
        maxTeamSize: Number(row[idx("maxteamsize")] || 1),
        day: Number(row[idx("day")] || 1),
        venueName: row[idx("venuename")] || row[idx("venue")] || undefined,
        timeDisplay: row[idx("timedisplay")] || undefined,
        eligibility: row[idx("eligibility")] || undefined,
        rules: (row[idx("rules")] || "")
          .split("|")
          .map((s) => s.trim())
          .filter(Boolean),
        maxParticipants: row[idx("maxparticipants")]
          ? Number(row[idx("maxparticipants")])
          : null,
      });
      if (item.success) draftsToStage.push(item.data);
    }
  }

  if (draftsToStage.length === 0) {
    return NextResponse.json({ error: "No valid event drafts parsed." }, { status: 400 });
  }

  // Strictly insert/stage into DRAFT queue (isPublished = false) so unreviewed events never auto-publish
  await withRlsContext({ role: "super_admin", userId: user.id }, async (tx) => {
    for (const ev of draftsToStage) {
      await tx
        .insert(schema.events)
        .values({
          slug: ev.slug,
          categorySlug: ev.categorySlug,
          title: ev.title,
          tagline: ev.tagline,
          description: ev.description,
          mode: ev.mode,
          minTeamSize: ev.minTeamSize,
          maxTeamSize: ev.maxTeamSize,
          day: ev.day,
          venueName: ev.venueName ?? null,
          timeDisplay: ev.timeDisplay ?? null,
          eligibility: ev.eligibility ?? null,
          rulesJson: ev.rules,
          maxParticipants: ev.maxParticipants ?? null,
          registrationOpen: false,
          registrationStatus: "upcoming",
          eventStatus: "upcoming",
          isPublished: false,
        })
        .onConflictDoNothing({ target: schema.events.slug });
    }
  });

  await recordAuditLog({
    actorUserId: user.id,
    actorEmail: user.email,
    action: "events_staged_as_draft",
    entity: "events",
    after: { count: draftsToStage.length, slugs: draftsToStage.map((d) => d.slug) },
  });

  return NextResponse.json(
    { stagedDraftsCount: draftsToStage.length, isPublished: false },
    { status: 201 }
  );
}
