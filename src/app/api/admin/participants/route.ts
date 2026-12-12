import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { isDatabaseConfigured } from "@/db";
import { withRlsContext } from "@/db/rls";
import * as schema from "@/db/schema";
import { requireAdminApiUser } from "@/lib/admin-guard";
import { recordAuditLog } from "@/lib/audit";
import { canAccessAdminDashboard, canScanEvent } from "@/lib/rbac";

const patchParticipantSchema = z.object({
  participantId: z.number().int().positive(),
  paymentStatus: z
    .enum(["pending", "paid", "verified", "failed", "refunded"])
    .optional(),
  eventSlug: z.string().trim().min(1).optional(),
  participationStatus: z
    .enum([
      "registered",
      "checked_in",
      "participated",
      "completed",
      "absent",
      "disqualified",
    ])
    .optional(),
});

export async function PATCH(request: Request) {
  const gate = await requireAdminApiUser({ permissionCheck: canAccessAdminDashboard });
  if ("response" in gate) return gate.response;
  const user = gate.user;

  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "Database not configured." }, { status: 503 });
  }

  const body = await request.json().catch(() => null);
  const parsed = patchParticipantSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid participant update payload." }, { status: 400 });
  }

  const { participantId, paymentStatus, eventSlug, participationStatus } = parsed.data;
  if (!paymentStatus && !(eventSlug && participationStatus)) {
    return NextResponse.json(
      { error: "Provide paymentStatus or both eventSlug and participationStatus." },
      { status: 400 }
    );
  }

  if (eventSlug && !canScanEvent(user.adminRoles, eventSlug)) {
    return NextResponse.json(
      { error: "Not authorized to update participation status for this event." },
      { status: 403 }
    );
  }

  const outcome = await withRlsContext(
    { role: "super_admin", userId: user.id },
    async (tx) => {
      const [participant] = await tx
        .select()
        .from(schema.participants)
        .where(eq(schema.participants.id, participantId))
        .limit(1);
      if (!participant) return null;

      let beforePaymentStatus: string | null = null;
      let afterPaymentStatus: string | null = null;
      if (paymentStatus) {
        const [reg] = await tx
          .select()
          .from(schema.registrations)
          .where(eq(schema.registrations.leaderParticipantId, participant.id))
          .limit(1);
        beforePaymentStatus = reg?.status ?? null;
        if (reg) {
          await tx
            .update(schema.registrations)
            .set({ status: paymentStatus, updatedAt: new Date() })
            .where(eq(schema.registrations.id, reg.id));
          await tx
            .update(schema.payments)
            .set({ status: paymentStatus, verifiedAt: paymentStatus === "paid" || paymentStatus === "verified" ? new Date() : null })
            .where(eq(schema.payments.registrationId, reg.id));
        }
        afterPaymentStatus = paymentStatus;
      }

      let beforeParticipation: string | null = null;
      let afterParticipation: string | null = null;
      if (eventSlug && participationStatus) {
        const [existingEvReg] = await tx
          .select()
          .from(schema.eventRegistrations)
          .where(
            and(
              eq(schema.eventRegistrations.participantId, participant.id),
              eq(schema.eventRegistrations.eventSlug, eventSlug)
            )
          )
          .limit(1);
        beforeParticipation = existingEvReg?.status ?? null;

        if (existingEvReg) {
          await tx
            .update(schema.eventRegistrations)
            .set({ status: participationStatus, updatedAt: new Date() })
            .where(eq(schema.eventRegistrations.id, existingEvReg.id));
        } else {
          await tx.insert(schema.eventRegistrations).values({
            participantId: participant.id,
            eventSlug,
            status: participationStatus,
          });
        }
        afterParticipation = participationStatus;
      }

      return {
        publicId: participant.publicId || participant.participantCode,
        beforePaymentStatus,
        afterPaymentStatus,
        eventSlug: eventSlug ?? null,
        beforeParticipation,
        afterParticipation,
      };
    }
  );

  if (!outcome) {
    return NextResponse.json({ error: "Participant not found." }, { status: 404 });
  }

  await recordAuditLog({
    actorUserId: user.id,
    actorEmail: user.email,
    action: "participant_status_updated",
    entity: "participants",
    entityId: outcome.publicId,
    before: {
      paymentStatus: outcome.beforePaymentStatus,
      participationStatus: outcome.beforeParticipation,
      eventSlug: outcome.eventSlug,
    },
    after: {
      paymentStatus: outcome.afterPaymentStatus,
      participationStatus: outcome.afterParticipation,
      eventSlug: outcome.eventSlug,
    },
  });

  return NextResponse.json({ ok: true, ...outcome });
}
