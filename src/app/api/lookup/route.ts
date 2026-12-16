import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { eq, or } from "drizzle-orm";
import { z } from "zod";
import { eventsData } from "@/data/events";
import { isDatabaseConfigured } from "@/db";
import { withRlsContext, type RlsDb } from "@/db/rls";
import * as schema from "@/db/schema";
import { hashIpAddress } from "@/lib/audit";
import {
  constantTimeMatchDob,
  deriveEventCompletionStatus,
  GENERIC_LOOKUP_ERROR,
  isValidLookupParticipantId,
  LOOKUP_COOKIE_NAME,
  LOOKUP_LOCKOUT_MINUTES,
  LOOKUP_MAX_FAILURES,
  LOOKUP_SESSION_TTL_SECONDS,
  maskMobileNumber,
  signLookupSessionToken,
  verifyLookupSessionToken,
  verifyTurnstileToken,
} from "@/lib/lookup";
import { normalizeParticipantCode } from "@/lib/participant-id";
import {
  checkPersistentRateLimit,
  countRecentFailedLookups,
  recordLookupAttempt,
} from "@/lib/rate-limit-db";
import { normalizeDob } from "@/lib/registrations/schemas";

const lookupPostSchema = z.object({
  participantId: z.string().trim().min(5).max(40),
  dob: z.string().trim().min(8).max(16),
  turnstileToken: z.string().trim().optional(),
});

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate, private",
  Pragma: "no-cache",
  "X-Robots-Tag": "noindex, nofollow, noarchive",
};

async function buildParticipantDashboardView(
  tx: RlsDb,
  participant: typeof schema.participants.$inferSelect
) {
  const [registration, eventRegRows, qrPassRows, attendanceRows] = await Promise.all([
    tx
      .select()
      .from(schema.registrations)
      .where(eq(schema.registrations.leaderParticipantId, participant.id))
      .limit(1)
      .then((rows) => rows[0] ?? null),
    tx
      .select()
      .from(schema.eventRegistrations)
      .where(eq(schema.eventRegistrations.participantId, participant.id)),
    tx
      .select()
      .from(schema.qrPasses)
      .where(eq(schema.qrPasses.participantId, participant.id))
      .limit(1),
    tx
      .select()
      .from(schema.attendance)
      .where(eq(schema.attendance.participantId, participant.id)),
  ]);

  const eventStatusMap = new Map(eventRegRows.map((r) => [r.eventSlug, r.status]));
  const slugSet = new Set<string>([
    ...(registration?.selectedEventSlugs ?? []),
    ...eventRegRows.map((r) => r.eventSlug),
  ]);

  const registeredSlugs = Array.from(slugSet);
  const dbEventRows = await tx.select().from(schema.events);
  const dbEventBySlug = new Map(dbEventRows.map((e) => [e.slug, e]));

  const now = new Date();
  const events = registeredSlugs.map((slug) => {
    const dbEv = dbEventBySlug.get(slug);
    const staticEv = eventsData.find((e) => e.slug === slug);
    const startsAtIso = dbEv?.startsAt?.toISOString() ?? dbEv?.startIso ?? staticEv?.startIso ?? null;
    const endsAtIso = dbEv?.endsAt?.toISOString() ?? dbEv?.endIso ?? staticEv?.endIso ?? null;
    const participationStatus = eventStatusMap.get(slug) ?? "registered";
    const completionStatus = deriveEventCompletionStatus({
      startsAtIso,
      endsAtIso,
      participationStatus,
      now,
    });

    const dayNum = dbEv?.day ?? staticEv?.day ?? 1;
    return {
      slug,
      title: dbEv?.title ?? staticEv?.title ?? slug,
      dateDisplay: dayNum === 2 ? "24 January 2027" : "23 January 2027",
      timeDisplay: dbEv?.timeDisplay ?? staticEv?.timeDisplay ?? "Schedule TBA",
      venueName: dbEv?.venueName ?? staticEv?.venue ?? "TCE Campus",
      registrationStatus: registration?.status ?? "registered",
      participationStatus,
      completionStatus,
    };
  });

  const completedCount = events.filter((e) => e.completionStatus === "Completed").length;
  const remainingCount = events.length - completedCount;
  const displayId =
    participant.registrationId || participant.publicId || participant.participantCode;
  const qrPass = qrPassRows[0] ?? null;

  return {
    publicId: displayId,
    fullName: participant.fullName,
    collegeName: participant.collegeName,
    department: participant.department,
    yearOfStudy: participant.yearOfStudy,
    maskedMobile: maskMobileNumber(participant.phone),
    entitlement: participant.entitlement,
    packageLabel:
      participant.entitlement === "all_events"
        ? "Legacy pass (all events)"
        : "Standard pass (up to 4 events)",
    paymentStatus: registration?.status ?? "pending",
    counters: {
      totalEvents: events.length,
      completedEvents: completedCount,
      remainingEvents: remainingCount,
    },
    events,
    attendanceCount: attendanceRows.length,
    pass: qrPass
      ? {
          participantCode: displayId,
          fullName: participant.fullName,
          collegeName: participant.collegeName,
          department: participant.department,
          yearOfStudy: participant.yearOfStudy,
          registeredEvents: events.map((e) => e.title),
          passCode: qrPass.passCode,
          signedToken: qrPass.signedPayload,
          status: registration?.status ?? "pending",
        }
      : null,
  };
}

export async function GET() {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ authenticated: false }, { status: 200, headers: NO_STORE_HEADERS });
  }

  const jar = await cookies();
  const session = verifyLookupSessionToken(jar.get(LOOKUP_COOKIE_NAME)?.value);
  if (!session) {
    return NextResponse.json({ authenticated: false }, { status: 200, headers: NO_STORE_HEADERS });
  }

  const view = await withRlsContext(
    { role: "participant", participantId: session.pid },
    async (tx) => {
      const [participant] = await tx
        .select()
        .from(schema.participants)
        .where(eq(schema.participants.id, session.pid))
        .limit(1);
      if (!participant) return null;
      return buildParticipantDashboardView(tx, participant);
    }
  );

  if (!view) {
    return NextResponse.json({ authenticated: false }, { status: 200, headers: NO_STORE_HEADERS });
  }

  return NextResponse.json(
    { authenticated: true, participant: view },
    { status: 200, headers: NO_STORE_HEADERS }
  );
}

export async function POST(request: Request) {
  const rawIp = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const ipHash = hashIpAddress(rawIp) || "local";

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "Lookup service is pending database provisioning." },
      { status: 503, headers: NO_STORE_HEADERS }
    );
  }

  const rl = await checkPersistentRateLimit({
    bucketKey: `lookup_ip:${ipHash}`,
    limit: 20,
    windowSeconds: 60,
  });
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many lookup requests from this network. Try again shortly." },
      { status: 429, headers: NO_STORE_HEADERS }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = lookupPostSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: GENERIC_LOOKUP_ERROR },
      { status: 401, headers: NO_STORE_HEADERS }
    );
  }

  const turnstile = await verifyTurnstileToken(parsed.data.turnstileToken, rawIp);
  if (!turnstile.ok) {
    return NextResponse.json(
      { error: turnstile.error || "Security challenge failed." },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  const normalizedId = normalizeParticipantCode(parsed.data.participantId);
  const normalizedDob = normalizeDob(parsed.data.dob);

  if (!isValidLookupParticipantId(normalizedId) || !normalizedDob) {
    await recordLookupAttempt({ publicId: normalizedId || "INVALID", ipHash, success: false });
    return NextResponse.json(
      { error: GENERIC_LOOKUP_ERROR },
      { status: 401, headers: NO_STORE_HEADERS }
    );
  }

  const recentFailures = await countRecentFailedLookups(normalizedId, LOOKUP_LOCKOUT_MINUTES);
  if (recentFailures >= LOOKUP_MAX_FAILURES) {
    return NextResponse.json(
      {
        error: `Too many failed attempts for this ID. Locked for ${LOOKUP_LOCKOUT_MINUTES} minutes.`,
        locked: true,
      },
      { status: 429, headers: NO_STORE_HEADERS }
    );
  }

  const participant = await withRlsContext({ role: "system_worker" }, async (tx) => {
    const rows = await tx
      .select()
      .from(schema.participants)
      .where(
        or(
          eq(schema.participants.registrationId, normalizedId),
          eq(schema.participants.publicId, normalizedId),
          eq(schema.participants.tracesId, normalizedId),
          eq(schema.participants.participantCode, normalizedId)
        )
      )
      .limit(1);
    return rows[0] ?? null;
  });

  const dobMatched = constantTimeMatchDob(normalizedDob, participant?.dob ?? null);

  if (!participant || !dobMatched) {
    await recordLookupAttempt({ publicId: normalizedId, ipHash, success: false });
    return NextResponse.json(
      { error: GENERIC_LOOKUP_ERROR },
      { status: 401, headers: NO_STORE_HEADERS }
    );
  }

  await recordLookupAttempt({ publicId: normalizedId, ipHash, success: true });

  const view = await withRlsContext(
    { role: "participant", participantId: participant.id },
    (tx) => buildParticipantDashboardView(tx, participant)
  );

  const token = signLookupSessionToken(participant.id, view.publicId);
  const res = NextResponse.json(
    { authenticated: true, participant: view },
    { status: 200, headers: NO_STORE_HEADERS }
  );

  res.cookies.set(LOOKUP_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: LOOKUP_SESSION_TTL_SECONDS,
  });

  return res;
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true }, { status: 200, headers: NO_STORE_HEADERS });
  res.cookies.set(LOOKUP_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
  return res;
}
