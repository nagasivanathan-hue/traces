import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb, isDatabaseConfigured } from "@/db";
import * as schema from "@/db/schema";
import { getSessionUser } from "@/lib/auth";
import { canEnterResults, canPublishResults } from "@/lib/rbac";

const resultSchema = z.object({
  eventSlug: z.string().trim().min(1),
  participantOrTeam: z.string().trim().min(2).max(160),
  college: z.string().trim().max(180).optional(),
  position: z.number().int().min(1).max(10),
  awardCategory: z.enum([
    "Winner",
    "Runner-up",
    "Second Runner-up",
    "Special Mention",
    "Participation",
  ]),
  score: z.number().int().optional(),
  points: z.number().int().min(0).max(100).default(0),
  judgeRemarks: z.string().trim().max(500).optional(),
  publish: z.boolean().optional().default(false),
});

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user || !canEnterResults(user.adminRoles)) {
    return NextResponse.json({ error: "Coordinator or Admin access required." }, { status: 403 });
  }
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "Database not configured." }, { status: 503 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  const parsed = resultSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid result payload." }, { status: 400 });
  }

  if (parsed.data.publish && !canPublishResults(user.adminRoles)) {
    return NextResponse.json(
      { error: "Only Festival Admin or Super Admin can publish results publicly." },
      { status: 403 }
    );
  }

  const db = getDb();
  const [inserted] = await db
    .insert(schema.results)
    .values({
      eventSlug: parsed.data.eventSlug,
      participantOrTeam: parsed.data.participantOrTeam,
      college: parsed.data.college || null,
      position: parsed.data.position,
      awardCategory: parsed.data.awardCategory,
      score: parsed.data.score ?? null,
      points: parsed.data.points,
      judgeRemarks: parsed.data.judgeRemarks || null,
      published: Boolean(parsed.data.publish),
      publishedAt: parsed.data.publish ? new Date() : null,
    })
    .returning();

  await db.insert(schema.auditLogs).values({
    userId: user.id,
    action: parsed.data.publish ? "result_published" : "result_drafted",
    affectedEntity: "results",
    affectedRecordId: String(inserted?.id ?? parsed.data.eventSlug),
    detailsJson: parsed.data,
  });

  return NextResponse.json({ result: inserted }, { status: 201 });
}

export async function PATCH(request: Request) {
  const user = await getSessionUser();
  if (!user || !canPublishResults(user.adminRoles)) {
    return NextResponse.json({ error: "Admin authorization required." }, { status: 403 });
  }
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "Database not configured." }, { status: 503 });
  }

  const body = (await request.json().catch(() => null)) as { id?: number; published?: boolean } | null;
  if (!body?.id || typeof body.published !== "boolean") {
    return NextResponse.json({ error: "Result id and published boolean required." }, { status: 400 });
  }

  const db = getDb();
  const [updated] = await db
    .update(schema.results)
    .set({
      published: body.published,
      publishedAt: body.published ? new Date() : null,
    })
    .where(eq(schema.results.id, body.id))
    .returning();

  return NextResponse.json({ result: updated });
}
