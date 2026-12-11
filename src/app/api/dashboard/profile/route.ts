import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { isDatabaseConfigured } from "@/db";
import { withRlsContext } from "@/db/rls";
import * as schema from "@/db/schema";
import { getSessionUser } from "@/lib/auth";
import { maskMobileNumber } from "@/lib/lookup";

const NO_STORE = {
  "Cache-Control": "no-store",
  "X-Robots-Tag": "noindex, nofollow, noarchive",
};

const updateProfileSchema = z.object({
  department: z.string().trim().max(120).optional(),
  yearOfStudy: z.string().trim().max(40).optional(),
  city: z.string().trim().max(80).optional(),
  state: z.string().trim().max(80).optional(),
});

export async function PATCH(request: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401, headers: NO_STORE });
  }
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "Database not configured." }, { status: 503, headers: NO_STORE });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400, headers: NO_STORE });
  }

  const parsed = updateProfileSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid profile fields." }, { status: 400, headers: NO_STORE });
  }

  const updated = await withRlsContext({ role: "system_worker" }, async (tx) => {
    const [participant] = await tx
      .select()
      .from(schema.participants)
      .where(eq(schema.participants.email, user.email.toLowerCase()));
    if (!participant) return null;

    const [row] = await tx
      .update(schema.participants)
      .set({
        department: parsed.data.department ?? participant.department,
        yearOfStudy: parsed.data.yearOfStudy ?? participant.yearOfStudy,
        city: parsed.data.city ?? participant.city,
        state: parsed.data.state ?? participant.state,
        updatedAt: new Date(),
      })
      .where(eq(schema.participants.id, participant.id))
      .returning({
        publicId: schema.participants.publicId,
        participantCode: schema.participants.participantCode,
        fullName: schema.participants.fullName,
        collegeName: schema.participants.collegeName,
        department: schema.participants.department,
        yearOfStudy: schema.participants.yearOfStudy,
        city: schema.participants.city,
        state: schema.participants.state,
        phone: schema.participants.phone,
      });
    return row ?? null;
  });

  if (!updated) {
    return NextResponse.json({ error: "Participant record not found for account." }, { status: 404, headers: NO_STORE });
  }

  return NextResponse.json(
    {
      participant: {
        participantCode: updated.publicId || updated.participantCode,
        fullName: updated.fullName,
        collegeName: updated.collegeName,
        department: updated.department,
        yearOfStudy: updated.yearOfStudy,
        city: updated.city,
        state: updated.state,
        maskedMobile: maskMobileNumber(updated.phone),
      },
    },
    { headers: NO_STORE }
  );
}
