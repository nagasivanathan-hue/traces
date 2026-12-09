import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb, isDatabaseConfigured } from "@/db";
import * as schema from "@/db/schema";
import { getSessionUser } from "@/lib/auth";

const updateProfileSchema = z.object({
  phone: z.string().trim().regex(/^[+\d][\d\s-]{6,18}$/).optional(),
  department: z.string().trim().max(120).optional(),
  yearOfStudy: z.string().trim().max(40).optional(),
  city: z.string().trim().max(80).optional(),
  state: z.string().trim().max(80).optional(),
});

export async function PATCH(request: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "Database not configured." }, { status: 503 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = updateProfileSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid profile fields." }, { status: 400 });
  }

  const db = getDb();
  const [participant] = await db
    .select()
    .from(schema.participants)
    .where(eq(schema.participants.email, user.email.toLowerCase()));

  if (!participant) {
    return NextResponse.json({ error: "Participant record not found for account." }, { status: 404 });
  }

  const [updated] = await db
    .update(schema.participants)
    .set({
      phone: parsed.data.phone ?? participant.phone,
      department: parsed.data.department ?? participant.department,
      yearOfStudy: parsed.data.yearOfStudy ?? participant.yearOfStudy,
      city: parsed.data.city ?? participant.city,
      state: parsed.data.state ?? participant.state,
      updatedAt: new Date(),
    })
    .where(eq(schema.participants.id, participant.id))
    .returning();

  return NextResponse.json({ participant: updated });
}
