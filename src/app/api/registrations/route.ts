import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { siteConfig, isRegistrationClosed } from "@/config/site";
import { getDb, isDatabaseConfigured } from "@/db";
import * as schema from "@/db/schema";
import { eventsData } from "@/data/events";
import { allocateNextParticipantCode } from "@/lib/participant-id";
import { signPassPayload } from "@/lib/pass";
import { checkRateLimit } from "@/lib/rate-limit";
import { analyzeScheduleConflicts } from "@/lib/shortlist";

const teamMemberSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(180),
  phone: z.string().trim().min(7).max(20),
  collegeName: z.string().trim().max(180).optional(),
});

const registrationBodySchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(180),
  phone: z.string().trim().regex(/^[+\d][\d\s-]{6,18}$/, "Enter a valid mobile number"),
  gender: z.string().trim().max(32).optional(),
  collegeName: z.string().trim().min(2).max(180),
  collegeType: z.string().trim().max(60).optional(),
  city: z.string().trim().max(80).optional(),
  state: z.string().trim().max(80).optional(),
  department: z.string().trim().max(120).optional(),
  yearOfStudy: z.string().trim().max(40).optional(),
  primaryEventSlug: z.string().trim().min(1),
  selectedEventSlugs: z.array(z.string().trim().min(1)).min(1).max(10),
  teamName: z.string().trim().max(120).optional(),
  teamMembers: z.array(teamMemberSchema).max(14).optional().default([]),
  utrReference: z.string().trim().max(80).optional(),
});

export async function POST(request: Request) {
  const clientIp =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const rl = checkRateLimit(`register:${clientIp}`, 12, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many registration attempts. Please wait a minute and retry." },
      { status: 429 }
    );
  }

  if (isRegistrationClosed()) {
    return NextResponse.json(
      { error: `Registrations closed on ${siteConfig.registrationDeadline.display}.` },
      { status: 403 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = registrationBodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const primaryEvent = eventsData.find((ev) => ev.slug === data.primaryEventSlug);
  if (!primaryEvent) {
    return NextResponse.json({ error: "Unknown primary competition selected." }, { status: 400 });
  }

  const uniqueSlugs = Array.from(new Set([primaryEvent.slug, ...data.selectedEventSlugs]));
  const selectedEvents = uniqueSlugs
    .map((slug) => eventsData.find((ev) => ev.slug === slug))
    .filter((ev): ev is (typeof eventsData)[number] => Boolean(ev));

  if (selectedEvents.length !== uniqueSlugs.length) {
    return NextResponse.json({ error: "One or more selected competitions are invalid." }, { status: 400 });
  }

  const totalTeamCount = 1 + data.teamMembers.length;
  if (
    totalTeamCount < primaryEvent.teamSize.min ||
    totalTeamCount > primaryEvent.teamSize.max
  ) {
    return NextResponse.json(
      {
        error: `${primaryEvent.title} requires ${primaryEvent.teamSize.min}–${primaryEvent.teamSize.max} total participant(s). Received ${totalTeamCount}.`,
      },
      { status: 400 }
    );
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      {
        error:
          "Database is not configured yet (pending Neon Postgres provisioning). Use the official Google Form link until Postgres is live.",
        fallbackUrl: siteConfig.urls.registration,
      },
      { status: 503 }
    );
  }

  const db = getDb();
  const normalizedEmail = data.email.toLowerCase();

  // Duplicate registration prevention per email
  const existingParticipants = await db
    .select({ id: schema.participants.id, participantCode: schema.participants.participantCode })
    .from(schema.participants)
    .where(eq(schema.participants.email, normalizedEmail));

  if (existingParticipants.length > 0) {
    return NextResponse.json(
      {
        error: `A registration with ${normalizedEmail} already exists (${existingParticipants[0]?.participantCode}). Sign in or use Participant Lookup to view your pass.`,
      },
      { status: 409 }
    );
  }

  // Atomic backend TRACES27-XXXXX generation via PostgreSQL sequence
  const participantCode = await allocateNextParticipantCode(db);
  const regCode = participantCode;
  const passCode = `PASS-${participantCode}`;

  const [participant] = await db
    .insert(schema.participants)
    .values({
      participantCode,
      fullName: data.fullName,
      email: normalizedEmail,
      phone: data.phone,
      gender: data.gender || null,
      collegeName: data.collegeName,
      collegeType: data.collegeType || null,
      city: data.city || null,
      state: data.state || null,
      department: data.department || null,
      yearOfStudy: data.yearOfStudy || null,
    })
    .returning();

  if (!participant) {
    return NextResponse.json({ error: "Failed to save participant record." }, { status: 500 });
  }

  let teamId: number | null = null;
  if (data.teamMembers.length > 0 || data.teamName) {
    const teamCode = `TM-${participantCode.replace("TRACES27-", "")}`;
    const [team] = await db
      .insert(schema.teams)
      .values({
        teamCode,
        teamName: data.teamName || `${data.fullName}'s Team`,
        eventSlug: primaryEvent.slug,
        leaderParticipantId: participant.id,
      })
      .returning();
    teamId = team?.id ?? null;
  }

  const [registration] = await db
    .insert(schema.registrations)
    .values({
      regCode,
      leaderParticipantId: participant.id,
      teamId,
      primaryEventSlug: primaryEvent.slug,
      selectedEventSlugs: uniqueSlugs,
      teamName: data.teamName || null,
      status: data.utrReference ? "paid" : "pending",
      totalFeeInr: siteConfig.registrationFee.amountInr,
    })
    .returning();

  if (!registration) {
    return NextResponse.json({ error: "Failed to create registration record." }, { status: 500 });
  }

  if (data.teamMembers.length > 0) {
    for (const m of data.teamMembers) {
      const memberCode = await allocateNextParticipantCode(db);
      const [memberParticipant] = await db
        .insert(schema.participants)
        .values({
          participantCode: memberCode,
          fullName: m.fullName,
          email: m.email.toLowerCase(),
          phone: m.phone,
          collegeName: m.collegeName || data.collegeName,
        })
        .onConflictDoNothing()
        .returning();

      await db.insert(schema.teamMembers).values({
        registrationId: registration.id,
        teamId,
        participantId: memberParticipant?.id ?? null,
        fullName: m.fullName,
        email: m.email.toLowerCase(),
        phone: m.phone,
        collegeName: m.collegeName || data.collegeName,
      });
    }
  }

  await db.insert(schema.payments).values({
    registrationId: registration.id,
    amountInr: siteConfig.registrationFee.amountInr,
    provider: "manual",
    utrReference: data.utrReference || null,
    status: "pending",
  });

  const signedToken = signPassPayload({
    passCode,
    regCode: participantCode,
    holderName: data.fullName,
    issuedAt: new Date().toISOString(),
  });

  await db.insert(schema.qrPasses).values({
    passCode,
    participantId: participant.id,
    registrationId: registration.id,
    signedPayload: signedToken,
  });

  const conflicts = analyzeScheduleConflicts(selectedEvents, 15);
  await db.insert(schema.auditLogs).values({
    action: "registration_created",
    affectedEntity: "participant",
    affectedRecordId: participantCode,
    detailsJson: {
      events: uniqueSlugs,
      teamCount: totalTeamCount,
      conflictCount: conflicts.conflicts.length,
    },
  });

  // Queue notification record cleanly (no fake email delivery claim)
  const emailConfigured = Boolean(process.env.RESEND_API_KEY || process.env.SMTP_HOST);
  await db.insert(schema.notifications).values({
    recipientEmail: normalizedEmail,
    recipientParticipantId: participant.id,
    channel: emailConfigured ? "email" : "dashboard",
    type: "registration_confirmation",
    title: `${siteConfig.name} 2027 Pass Issued (${participantCode})`,
    message: `Your registration covering ${selectedEvents.map((e) => e.title).join(", ")} is recorded.`,
    subject: `${siteConfig.name} 2027 Registration — ${participantCode}`,
    status: emailConfigured ? "queued" : "dashboard_only",
    payloadJson: { requestId: crypto.randomUUID(), emailConfigured },
  });

  return NextResponse.json(
    {
      participantCode,
      regCode,
      passCode,
      signedToken,
      status: registration.status,
      amountInr: registration.totalFeeInr,
      emailDispatched: false,
      pass: {
        participantCode,
        fullName: data.fullName,
        collegeName: data.collegeName,
        department: data.department ?? null,
        yearOfStudy: data.yearOfStudy ?? null,
        registeredEvents: selectedEvents.map((e) => e.title),
        passCode,
        signedToken,
        status: registration.status,
      },
    },
    { status: 201 }
  );
}
