import { NextResponse } from "next/server";
import { and, eq, or } from "drizzle-orm";
import { z } from "zod";
import { isDatabaseConfigured } from "@/db";
import { withRlsContext } from "@/db/rls";
import * as schema from "@/db/schema";
import { requireAdminApiUser } from "@/lib/admin-guard";
import { recordAuditLog } from "@/lib/audit";
import {
  isValidParticipantCode,
  isValidPublicId,
  normalizeParticipantCode,
} from "@/lib/participant-id";
import { verifySignedPass } from "@/lib/pass";
import { canScanEvent, hasAnyRole, resolveCoordinatorCategory } from "@/lib/rbac";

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

  const body = await request.json().catch(() => null);
  const parsed = scanSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { valid: false, status: "error", error: "INVALID — Malformed scan payload.", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { token, participantCode: rawCode, checkType, eventSlug, checkInMethod, allowCorrection, notes } =
    parsed.data;

  if (!canScanEvent(user.adminRoles, eventSlug)) {
    return NextResponse.json(
      { valid: false, status: "error", error: "You are not authorized to check in participants for this event." },
      { status: 403 }
    );
  }

  if (checkType === "event_reporting" && !eventSlug) {
    return NextResponse.json(
      { valid: false, status: "error", error: "Select an event before recording venue attendance." },
      { status: 400 }
    );
  }

  let targetCode: string | null = null;
  if (token) {
    const verified = verifySignedPass(token);
    if (!verified.valid) {
      return NextResponse.json(
        { valid: false, status: "error", error: "INVALID — Expired or tampered QR verification token." },
        { status: 400 }
      );
    }
    targetCode = normalizeParticipantCode(verified.payload.regCode);
  } else if (rawCode) {
    const norm = normalizeParticipantCode(rawCode);
    if (!isValidParticipantCode(norm) && !isValidPublicId(norm)) {
      return NextResponse.json(
        {
          valid: false,
          status: "error",
          error: "INVALID — Expected TRACESTONE_27_XXXXXXXX or TRACES27-XXXXX.",
        },
        { status: 400 }
      );
    }
    targetCode = norm;
  }

  if (!isDatabaseConfigured() || !targetCode) {
    return NextResponse.json(
      { valid: false, status: "error", error: "Database pending Neon Postgres provisioning." },
      { status: 503 }
    );
  }

  if (allowCorrection && !hasAnyRole(user.adminRoles, ["super_admin", "festival_admin"])) {
    return NextResponse.json(
      { valid: false, status: "error", error: "Only Festival Admin or Super Admin can override duplicate check-in." },
      { status: 403 }
    );
  }

  const isSuperOrStaff = hasAnyRole(user.adminRoles, [
    "super_admin",
    "festival_admin",
    "registration_staff",
    "registration_desk",
  ]);
  const rlsRole = isSuperOrStaff ? "super_admin" : "coordinator";

  const result = await withRlsContext(
    {
      role: rlsRole,
      userId: user.id,
      categorySlug: resolveCoordinatorCategory(user.adminRoles),
    },
    async (tx) => {
      const [participant] = await tx
        .select()
        .from(schema.participants)
        .where(
          or(
            eq(schema.participants.participantCode, targetCode!),
            eq(schema.participants.publicId, targetCode!)
          )
        );

      if (!participant) {
        return { kind: "not_found" as const };
      }

      const [registration] = await tx
        .select()
        .from(schema.registrations)
        .where(eq(schema.registrations.leaderParticipantId, participant.id));

      const evRegList = eventSlug
        ? await tx
            .select()
            .from(schema.eventRegistrations)
            .where(
              and(
                eq(schema.eventRegistrations.participantId, participant.id),
                eq(schema.eventRegistrations.eventSlug, eventSlug)
              )
            )
        : [];

      const registeredForEvent =
        checkType !== "event_reporting" ||
        !eventSlug ||
        evRegList.length > 0 ||
        Boolean(registration?.selectedEventSlugs.includes(eventSlug));

      if (!registration && evRegList.length === 0) {
        return { kind: "no_reg" as const, participant };
      }

      if (!registeredForEvent) {
        return { kind: "wrong_event" as const, participant };
      }

      const [pass] = registration
        ? await tx
            .select()
            .from(schema.qrPasses)
            .where(eq(schema.qrPasses.registrationId, registration.id))
        : [];

      if (pass && (pass.revokedAt || pass.status === "revoked")) {
        return { kind: "revoked" as const, participant };
      }

      const existingScans = await tx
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
        return { kind: "duplicate" as const, participant };
      }

      if (!pass) {
        // Record event_registrations status cleanly even when legacy import lacks a qrPasses row
        if (checkType === "event_reporting" && eventSlug) {
          await tx
            .update(schema.eventRegistrations)
            .set({ status: "checked_in", updatedAt: new Date() })
            .where(
              and(
                eq(schema.eventRegistrations.participantId, participant.id),
                eq(schema.eventRegistrations.eventSlug, eventSlug)
              )
            );
        }
        return { kind: "ok" as const, participant, recordId: participant.id };
      }

      const [record] = await tx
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

      if (checkType === "event_reporting" && eventSlug) {
        await tx
          .update(schema.eventRegistrations)
          .set({ status: "checked_in", updatedAt: new Date() })
          .where(
            and(
              eq(schema.eventRegistrations.participantId, participant.id),
              eq(schema.eventRegistrations.eventSlug, eventSlug)
            )
          );
      }

      return { kind: "ok" as const, participant, recordId: record?.id ?? participant.id };
    }
  );

  if (result.kind === "not_found") {
    return NextResponse.json(
      { valid: false, status: "error", error: `INVALID — Participant ${targetCode} not found.` },
      { status: 404 }
    );
  }

  const summary = {
    participantCode: result.participant.publicId || result.participant.participantCode,
    fullName: result.participant.fullName,
    collegeName: result.participant.collegeName,
  };

  if (result.kind === "no_reg") {
    return NextResponse.json(
      { valid: false, status: "error", error: "INVALID — No active registration found.", participant: summary },
      { status: 404 }
    );
  }
  if (result.kind === "wrong_event") {
    return NextResponse.json(
      { valid: false, status: "error", error: "INVALID — Participant not registered for this event.", participant: summary },
      { status: 403 }
    );
  }
  if (result.kind === "revoked") {
    return NextResponse.json(
      { valid: false, status: "error", error: "INVALID — Pass has been revoked.", participant: summary },
      { status: 403 }
    );
  }
  if (result.kind === "duplicate") {
    return NextResponse.json(
      {
        valid: true,
        duplicate: true,
        status: "warning",
        error: "ALREADY CHECKED-IN — Attendance already recorded.",
        participant: summary,
      },
      { status: 409 }
    );
  }

  await recordAuditLog({
    actorUserId: user.id,
    actorEmail: user.email,
    action: allowCorrection ? "attendance_corrected" : "attendance_recorded",
    entity: "attendance",
    entityId: String(result.recordId),
    after: {
      participantCode: summary.participantCode,
      eventSlug: eventSlug ?? null,
      checkType,
      checkInMethod,
    },
  });

  return NextResponse.json({
    valid: true,
    duplicate: false,
    status: "success",
    message: "VALID — Attendance recorded.",
    participant: summary,
    checkType,
    eventSlug: eventSlug ?? null,
  });
}
