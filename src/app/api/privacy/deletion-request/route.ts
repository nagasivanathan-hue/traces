import { NextResponse } from "next/server";
import { and, desc, eq, or } from "drizzle-orm";
import { z } from "zod";
import { isDatabaseConfigured } from "@/db";
import { withRlsContext } from "@/db/rls";
import * as schema from "@/db/schema";
import { hashIpAddress } from "@/lib/audit";
import {
  constantTimeMatchDob,
  GENERIC_LOOKUP_ERROR,
  isValidLookupParticipantId,
  LOOKUP_LOCKOUT_MINUTES,
  LOOKUP_MAX_FAILURES,
  verifyTurnstileToken,
} from "@/lib/lookup";
import { normalizeParticipantCode } from "@/lib/participant-id";
import { checkRateLimit } from "@/lib/rate-limit";
import {
  checkPersistentRateLimit,
  countRecentFailedLookups,
  recordLookupAttempt,
} from "@/lib/rate-limit-db";

const deletionRequestSchema = z.object({
  participantId: z.string().trim().min(5).max(40),
  dob: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD format"),
  reason: z.string().trim().max(500).optional().default(""),
  turnstileToken: z.string().trim().optional(),
});

export async function POST(request: Request) {
  const rawIp = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const ipHash = hashIpAddress(rawIp) || "local";

  if (isDatabaseConfigured()) {
    const rl = await checkPersistentRateLimit({
      bucketKey: `dpdp_req_ip:${ipHash}`,
      limit: 8,
      windowSeconds: 60,
    });
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Too many privacy requests. Please wait before trying again." },
        { status: 429, headers: { "Cache-Control": "no-store" } }
      );
    }
  } else {
    const memRl = checkRateLimit(`dpdp_req:${rawIp}`, 8, 60_000);
    if (!memRl.allowed) {
      return NextResponse.json(
        { error: "Too many privacy requests. Please wait before trying again." },
        { status: 429, headers: { "Cache-Control": "no-store" } }
      );
    }
  }

  const body = await request.json().catch(() => null);
  const parsed = deletionRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Provide a valid Participant ID and Date of Birth (YYYY-MM-DD)." },
      { status: 400, headers: { "Cache-Control": "no-store" } }
    );
  }

  const turnstile = await verifyTurnstileToken(parsed.data.turnstileToken, rawIp);
  if (!turnstile.ok) {
    return NextResponse.json(
      { error: turnstile.error || "Security challenge failed." },
      { status: 400, headers: { "Cache-Control": "no-store" } }
    );
  }

  const normalizedId = normalizeParticipantCode(parsed.data.participantId);
  if (!isValidLookupParticipantId(normalizedId)) {
    return NextResponse.json(
      { error: GENERIC_LOOKUP_ERROR },
      { status: 401, headers: { "Cache-Control": "no-store" } }
    );
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "Participant database is not configured in this environment." },
      { status: 503, headers: { "Cache-Control": "no-store" } }
    );
  }

  const recentFailures = await countRecentFailedLookups(normalizedId, LOOKUP_LOCKOUT_MINUTES);
  if (recentFailures >= LOOKUP_MAX_FAILURES) {
    return NextResponse.json(
      {
        error: `Too many failed attempts for this ID. Locked for ${LOOKUP_LOCKOUT_MINUTES} minutes.`,
        code: "ID_LOCKED",
      },
      { status: 429, headers: { "Cache-Control": "no-store" } }
    );
  }

  const participant = await withRlsContext({ role: "system_worker" }, async (tx) => {
    const [row] = await tx
      .select({
        id: schema.participants.id,
        publicId: schema.participants.publicId,
        participantCode: schema.participants.participantCode,
        dob: schema.participants.dob,
        deletedAt: schema.participants.deletedAt,
      })
      .from(schema.participants)
      .where(
        or(
          eq(schema.participants.publicId, normalizedId),
          eq(schema.participants.participantCode, normalizedId)
        )
      )
      .limit(1);
    return row ?? null;
  });

  const verified = constantTimeMatchDob(parsed.data.dob, participant?.dob);
  await recordLookupAttempt({
    publicId: normalizedId,
    ipHash,
    success: Boolean(participant && verified),
  });

  if (!participant || !verified) {
    return NextResponse.json(
      { error: GENERIC_LOOKUP_ERROR },
      { status: 401, headers: { "Cache-Control": "no-store" } }
    );
  }

  const effectivePublicId = participant.publicId ?? participant.participantCode;

  if (participant.deletedAt) {
    return NextResponse.json(
      {
        status: "purged",
        message: "Personal contact and identity fields for this participant have already been redacted.",
      },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  }

  const result = await withRlsContext({ role: "system_worker" }, async (tx) => {
    const [existingPending] = await tx
      .select({ id: schema.deletionRequests.id, status: schema.deletionRequests.status })
      .from(schema.deletionRequests)
      .where(
        and(
          eq(schema.deletionRequests.participantId, participant.id),
          or(
            eq(schema.deletionRequests.status, "pending"),
            eq(schema.deletionRequests.status, "approved")
          )
        )
      )
      .orderBy(desc(schema.deletionRequests.requestedAt))
      .limit(1);

    if (existingPending) {
      return { id: existingPending.id, alreadyQueued: true };
    }

    const [created] = await tx
      .insert(schema.deletionRequests)
      .values({
        participantId: participant.id,
        publicId: effectivePublicId,
        reason: parsed.data.reason || "Self-serve DPDP Act 2023 erasure request",
        status: "pending",
        ipHash,
      })
      .returning({ id: schema.deletionRequests.id });

    if (!created) {
      throw new Error("Failed to insert deletion request.");
    }
    return { id: created.id, alreadyQueued: false };
  });

  return NextResponse.json(
    {
      requestId: result.id,
      status: "pending",
      alreadyQueued: result.alreadyQueued,
      message: result.alreadyQueued
        ? "An erasure request for this Participant ID is already in the organiser review queue."
        : "Your DPDP erasure request has been queued. An authorised coordinator will verify and redact personal identifiers cleanly.",
    },
    { status: result.alreadyQueued ? 200 : 201, headers: { "Cache-Control": "no-store" } }
  );
}
