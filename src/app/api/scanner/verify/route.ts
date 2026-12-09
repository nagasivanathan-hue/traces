import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb, isDatabaseConfigured } from "@/db";
import * as schema from "@/db/schema";
import { requireAdminApiUser } from "@/lib/admin-guard";
import { recordAuditLog } from "@/lib/audit";
import { isValidParticipantCode, normalizeParticipantCode } from "@/lib/participant-id";
import { verifySignedPass } from "@/lib/pass";
import { canScanEvent, hasAnyRole } from "@/lib/rbac";

const scanSchema = z
  .object({
    token: z.string().trim().min(10).optional(),
    participantCode: z.string().trim().min(5).optional(),
    checkType: z.enum(["campus_gate", "event_reporting", "proshow_gate"]),
    eventSlug: z.string().trim().optional(),
    checkInMethod: z.enum(["qr", "manual"]).default("qr"),
    allowCorrection: z.boolean().optional().default(false),
    notes: z.string().trim().max(300).optional(),
  })
  .refine((v) => Boolean(v.token || v.participantCode), {
    message: "Supply a QR verification token or participant ID.",
  });

export async function POST(request: Request) {
  const gate = await requireAdminApiUser({ permissionCheck: (roles) => canScanEvent(roles) });
  if ("response" in gate) return gate.response;
  const user = gate.user;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = scanSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid scan payload.", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { token, participantCode: rawCode, checkType, eventSlug, checkInMethod, allowCorrection, notes } =
    parsed.data;

  if (!canScanEvent(user.adminRoles, eventSlug)) {
    return NextResponse.json(
      { error: "You are not authorized to check in participants for this event." },
      { status: 403 }
    );
  }

  if (checkType === "event_reporting" && !eventSlug) {
    return NextResponse.json(
      { error: "Select an event before recording venue attendance." },
      { status: 400 }
    );
  }

  let targetCode: string | null = null;
  if (token) {
    const verified = verifySignedPass(token);
    if (!verified.valid) {
      return NextResponse.json(
        { valid: false, status: "error", error: "Invalid or expired QR verification token." },
        { status: 400 }
      );
    }
    targetCode = verified.payload.regCode;
  } else if (rawCode) {
    const norm = normalizeParticipantCode(rawCode);
    if (!isValidParticipantCode(norm)) {
      return NextResponse.json(
        { valid: false, status: "error", error: "Invalid Participant ID format (expected TRACES27-XXXXX)." },
        { status: 400 }
      );
    }
    targetCode = norm;
  }

  if (!isDatabaseConfigured() || !targetCode) {
    return NextResponse.json(
      { error: "Database pending Neon Postgres provisioning." },
      { status: 503 }
    );
  }

  const db = getDb();
  const [participant] = await db
    .select()
    .from(schema.participants)
    .where(eq(schema.participants.participantCode, targetCode));

  if (!participant) {
    return NextResponse.json(
      { valid: false, status: "error", error: `Participant ${targetCode} not found.` },
      { status: 404 }
    );
  }

  const [registration] = await db
    .select()
    .from(schema.registrations)
    .where(eq(schema.registrations.leaderParticipantId, participant.id));

  if (!registration) {
    return NextResponse.json(
      { valid: false, status: "error", error: "No active registration found for participant." },
      { status: 404 }
    );
  }

  if (
    checkType === "event_reporting" &&
    eventSlug &&
    !registration.selectedEventSlugs.includes(eventSlug)
  ) {
    return NextResponse.json(
      {
        valid: false,
        status: "error",
        error: "Participant not registered for this event.",
        participant: {
          participantCode: participant.participantCode,
          fullName: participant.fullName,
          collegeName: participant.collegeName,
        },
      },
      { status: 403 }
    );
  }

  const [pass] = await db
    .select()
    .from(schema.qrPasses)
    .where(eq(schema.qrPasses.registrationId, registration.id));

  if (!pass || pass.revokedAt || pass.status === "revoked") {
    return NextResponse.json(
      { valid: false, status: "error", error: "Digital pass has been revoked or does not exist." },
      { status: 403 }
    );
  }

  // Duplicate check-in guard per (pass, eventSlug or gate checkType)
  const existingScans = await db
    .select()
    .from(schema.attendance)
    .where(
      eventSlug
        ? and(
            eq(schema.attendance.participantId, participant.id),
            eq(schema.attendance.eventSlug, eventSlug),
            eq(schema.attendance.status, "present")
          )
        : and(
            eq(schema.attendance.participantId, participant.id),
            eq(schema.attendance.checkType, checkType),
            eq(schema.attendance.status, "present")
          )
    );

  if (existingScans.length > 0 && !allowCorrection) {
    return NextResponse.json(
      {
        valid: true,
        duplicate: true,
        status: "warning",
        error: "Attendance already recorded.",
        participant: {
          participantCode: participant.participantCode,
          fullName: participant.fullName,
          collegeName: participant.collegeName,
        },
      },
      { status: 409 }
    );
  }

  if (allowCorrection && !hasAnyRole(user.adminRoles, ["super_admin", "festival_admin"])) {
    return NextResponse.json(
      { error: "Only Festival Admin or Super Admin can override duplicate check-in." },
      { status: 403 }
    );
  }

  const [record] = await db
    .insert(schema.attendance)
    .values({
      qrPassId: pass.id,
      participantId: participant.id,
      eventSlug: eventSlug || null,
      checkType,
      checkInMethod,
      status: allowCorrection ? "corrected" : "present",
      scannedByUserId: user.id,
      notes: notes || null,
    })
    .returning();

  await recordAuditLog({
    actorUserId: user.id,
    actorEmail: user.email,
    action: allowCorrection ? "attendance_corrected" : "attendance_recorded",
    entity: "attendance",
    entityId: String(record?.id ?? participant.participantCode),
    after: {
      participantCode: participant.participantCode,
      eventSlug: eventSlug ?? null,
      checkType,
      checkInMethod,
    },
  });

  return NextResponse.json({
    valid: true,
    duplicate: false,
    status: "success",
    message: "Valid participant — Attendance recorded.",
    participant: {
      participantCode: participant.participantCode,
      fullName: participant.fullName,
      collegeName: participant.collegeName,
    },
    checkType,
    eventSlug: eventSlug ?? null,
  });
}
