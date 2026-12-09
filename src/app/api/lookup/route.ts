import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb, isDatabaseConfigured } from "@/db";
import * as schema from "@/db/schema";
import { eventsData } from "@/data/events";
import { getSessionUser } from "@/lib/auth";
import {
  isValidParticipantCode,
  normalizeParticipantCode,
} from "@/lib/participant-id";
import { checkRateLimit } from "@/lib/rate-limit";

const lookupBodySchema = z.object({
  participantCode: z.string().trim().min(5).max(32),
  verificationEmail: z.string().trim().email().optional(),
});

export async function POST(request: Request) {
  const clientIp =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const rl = checkRateLimit(`lookup:${clientIp}`, 15, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many lookup attempts. Please wait a minute before trying again." },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = lookupBodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Enter a valid Participant ID (e.g. TRACES27-00001)." },
      { status: 400 }
    );
  }

  const normalizedCode = normalizeParticipantCode(parsed.data.participantCode);
  if (!isValidParticipantCode(normalizedCode)) {
    return NextResponse.json(
      { error: "Participant ID must follow format TRACES27-XXXXX (e.g. TRACES27-00001)." },
      { status: 400 }
    );
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      {
        error:
          "Participant Lookup database is pending Neon Postgres provisioning.",
      },
      { status: 503 }
    );
  }

  const db = getDb();
  const [participant] = await db
    .select()
    .from(schema.participants)
    .where(eq(schema.participants.participantCode, normalizedCode));

  if (!participant) {
    return NextResponse.json(
      { error: `No participant found matching ID ${normalizedCode}.` },
      { status: 404 }
    );
  }

  const sessionUser = await getSessionUser();
  const isStaff = Boolean(
    sessionUser?.adminRoles.some((r) =>
      ["super_admin", "festival_admin", "registration_desk", "event_coordinator"].includes(r.role)
    )
  );
  const participantEmailLower = participant.email?.toLowerCase() ?? null;
  const isSelfEmailMatch =
    Boolean(parsed.data.verificationEmail) &&
    Boolean(participantEmailLower) &&
    parsed.data.verificationEmail?.toLowerCase() === participantEmailLower;
  const isSignedInOwner =
    Boolean(sessionUser?.email) &&
    Boolean(participantEmailLower) &&
    sessionUser?.email.toLowerCase() === participantEmailLower;

  const authorizedForFullRecord = isStaff || isSelfEmailMatch || isSignedInOwner;

  const [registration] = await db
    .select()
    .from(schema.registrations)
    .where(eq(schema.registrations.leaderParticipantId, participant.id));

  if (!authorizedForFullRecord) {
    // Public mode: confirm minimal validity without leaking email, phone, or private records
    return NextResponse.json({
      verified: false,
      requiresEmailVerification: true,
      summary: {
        participantCode: participant.participantCode,
        passValid: Boolean(registration),
        registrationStatus: registration?.status ?? "pending",
        collegeName: participant.collegeName,
      },
    });
  }

  const [qrPass] = registration
    ? await db
        .select()
        .from(schema.qrPasses)
        .where(eq(schema.qrPasses.registrationId, registration.id))
    : [];

  const attendanceRows = await db
    .select()
    .from(schema.attendance)
    .where(eq(schema.attendance.participantId, participant.id));

  const resultRows = await db
    .select()
    .from(schema.results)
    .where(eq(schema.results.participantId, participant.id));

  const registeredSlugs = registration?.selectedEventSlugs ?? [];
  const registeredTitles = registeredSlugs.map(
    (s) => eventsData.find((e) => e.slug === s)?.title ?? s
  );

  return NextResponse.json({
    verified: true,
    requiresEmailVerification: false,
    participant: {
      participantCode: participant.participantCode,
      fullName: participant.fullName,
      collegeName: participant.collegeName,
      department: participant.department,
      yearOfStudy: participant.yearOfStudy,
      registrationStatus: registration?.status ?? "pending",
      registeredEvents: registeredTitles,
      attendance: attendanceRows.map((a) => ({
        eventSlug: a.eventSlug,
        checkType: a.checkType,
        scannedAt: a.scannedAt,
        status: a.status,
      })),
      achievements: resultRows
        .filter((r) => r.published)
        .map((r) => ({
          eventSlug: r.eventSlug,
          position: r.position,
          awardCategory: r.awardCategory,
        })),
      pass: qrPass
        ? {
            participantCode: participant.participantCode,
            fullName: participant.fullName,
            collegeName: participant.collegeName,
            department: participant.department,
            yearOfStudy: participant.yearOfStudy,
            registeredEvents: registeredTitles,
            passCode: qrPass.passCode,
            signedToken: qrPass.signedPayload,
            status: registration?.status ?? "pending",
          }
        : null,
    },
  });
}
