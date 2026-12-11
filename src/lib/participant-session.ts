import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { eventsData } from "@/data/events";
import { isDatabaseConfigured } from "@/db";
import { withRlsContext, type RlsDb } from "@/db/rls";
import * as schema from "@/db/schema";
import { getSessionUser, isAuthConfigured } from "@/lib/auth";
import {
  deriveEventCompletionStatus,
  LOOKUP_COOKIE_NAME,
  maskMobileNumber,
  verifyLookupSessionToken,
  type CompletionLabel,
} from "@/lib/lookup";
import type { DigitalPassData } from "@/components/pass/DigitalPassCard";

export interface ParticipantEventStatusSummary {
  slug: string;
  title: string;
  dateDisplay: string;
  timeDisplay: string;
  venueName: string;
  registrationStatus: string;
  participationStatus: string;
  completionStatus: CompletionLabel;
}

export interface AuthenticatedParticipantBundle {
  authReady: boolean;
  signedIn: boolean;
  authSource: "lookup_cookie" | "staff_session" | null;
  participant: {
    id: number;
    participantCode: string;
    fullName: string;
    maskedMobile: string;
    collegeName: string;
    department: string | null;
    yearOfStudy: string | null;
    city: string | null;
    state: string | null;
    entitlement: string;
    packageLabel: string;
  } | null;
  registrationStatus: string;
  counters: {
    totalEvents: number;
    completedEvents: number;
    remainingEvents: number;
  };
  teamName: string | null;
  teamMembers: Array<{ fullName: string; collegeName: string | null }>;
  registeredSlugs: string[];
  registeredEventTitles: string[];
  eventStatuses: ParticipantEventStatusSummary[];
  pass: DigitalPassData | null;
  attendance: Array<{
    eventSlug: string | null;
    checkType: string;
    scannedAt: string;
    status: string;
  }>;
  achievements: Array<{
    eventSlug: string;
    position: number;
    awardCategory: string;
    points: number;
  }>;
}

async function buildBundleFromParticipantRow(
  tx: RlsDb,
  participant: typeof schema.participants.$inferSelect,
  authSource: "lookup_cookie" | "staff_session"
): Promise<AuthenticatedParticipantBundle> {
  const [registration, eventRegRows, attendanceRows, resultRows, dbEventRows] =
    await Promise.all([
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
        .from(schema.attendance)
        .where(eq(schema.attendance.participantId, participant.id)),
      tx
        .select()
        .from(schema.results)
        .where(eq(schema.results.participantId, participant.id)),
      tx.select().from(schema.events),
    ]);

  const members = registration
    ? await tx
        .select({
          fullName: schema.teamMembers.fullName,
          collegeName: schema.teamMembers.collegeName,
        })
        .from(schema.teamMembers)
        .where(eq(schema.teamMembers.registrationId, registration.id))
    : [];

  const [qrPass] = await tx
    .select()
    .from(schema.qrPasses)
    .where(eq(schema.qrPasses.participantId, participant.id))
    .limit(1);

  const eventStatusMap = new Map(eventRegRows.map((r) => [r.eventSlug, r.status]));
  const registeredSlugs = Array.from(
    new Set<string>([
      ...(registration?.selectedEventSlugs ?? []),
      ...eventRegRows.map((r) => r.eventSlug),
    ])
  );
  const dbEventBySlug = new Map(dbEventRows.map((e) => [e.slug, e]));
  const now = new Date();

  const eventStatuses: ParticipantEventStatusSummary[] = registeredSlugs.map((slug) => {
    const dbEv = dbEventBySlug.get(slug);
    const staticEv = eventsData.find((e) => e.slug === slug);
    const startsAtIso =
      dbEv?.startsAt?.toISOString() ?? dbEv?.startIso ?? staticEv?.startIso ?? null;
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

  const completedEvents = eventStatuses.filter((e) => e.completionStatus === "Completed").length;
  const displayId = participant.publicId || participant.participantCode;
  const registeredEventTitles = eventStatuses.map((e) => e.title);

  return {
    authReady: true,
    signedIn: true,
    authSource,
    participant: {
      id: participant.id,
      participantCode: displayId,
      fullName: participant.fullName,
      maskedMobile: maskMobileNumber(participant.phone),
      collegeName: participant.collegeName,
      department: participant.department,
      yearOfStudy: participant.yearOfStudy,
      city: participant.city,
      state: participant.state,
      entitlement: participant.entitlement,
      packageLabel:
        participant.entitlement === "all_events"
          ? "Legacy pass (all events)"
          : "Tiered event registration",
    },
    registrationStatus: registration?.status ?? "pending",
    counters: {
      totalEvents: eventStatuses.length,
      completedEvents,
      remainingEvents: eventStatuses.length - completedEvents,
    },
    teamName: registration?.teamName ?? null,
    teamMembers: members,
    registeredSlugs,
    registeredEventTitles,
    eventStatuses,
    pass: qrPass
      ? {
          participantCode: displayId,
          fullName: participant.fullName,
          collegeName: participant.collegeName,
          department: participant.department,
          yearOfStudy: participant.yearOfStudy,
          registeredEvents: registeredEventTitles,
          passCode: qrPass.passCode,
          signedToken: qrPass.signedPayload,
          status: registration?.status ?? "pending",
        }
      : null,
    attendance: attendanceRows.map((a) => ({
      eventSlug: a.eventSlug,
      checkType: a.checkType,
      scannedAt: a.scannedAt.toISOString(),
      status: a.status,
    })),
    achievements: resultRows
      .filter((r) => r.published)
      .map((r) => ({
        eventSlug: r.eventSlug,
        position: r.position,
        awardCategory: r.awardCategory,
        points: r.points,
      })),
  };
}

export async function getAuthenticatedParticipantBundle(): Promise<AuthenticatedParticipantBundle> {
  if (!isDatabaseConfigured()) {
    return {
      authReady: false,
      signedIn: false,
      authSource: null,
      participant: null,
      registrationStatus: "pending",
      counters: { totalEvents: 0, completedEvents: 0, remainingEvents: 0 },
      teamName: null,
      teamMembers: [],
      registeredSlugs: [],
      registeredEventTitles: [],
      eventStatuses: [],
      pass: null,
      attendance: [],
      achievements: [],
    };
  }

  // 1. Canonical ID + DOB Lookup signed httpOnly cookie session
  const jar = await cookies();
  const lookupSession = verifyLookupSessionToken(jar.get(LOOKUP_COOKIE_NAME)?.value);
  if (lookupSession) {
    const bundle = await withRlsContext(
      { role: "participant", participantId: lookupSession.pid },
      async (tx) => {
        const [participant] = await tx
          .select()
          .from(schema.participants)
          .where(eq(schema.participants.id, lookupSession.pid))
          .limit(1);
        if (!participant) return null;
        return buildBundleFromParticipantRow(tx, participant, "lookup_cookie");
      }
    );
    if (bundle) return bundle;
  }

  // 2. Fallback: authenticated staff/coordinator session if auth configured
  const user = isAuthConfigured() ? await getSessionUser() : null;
  if (!user) {
    return {
      authReady: true,
      signedIn: false,
      authSource: null,
      participant: null,
      registrationStatus: "pending",
      counters: { totalEvents: 0, completedEvents: 0, remainingEvents: 0 },
      teamName: null,
      teamMembers: [],
      registeredSlugs: [],
      registeredEventTitles: [],
      eventStatuses: [],
      pass: null,
      attendance: [],
      achievements: [],
    };
  }

  const matched = await withRlsContext({ role: "system_worker" }, async (tx) => {
    const [participant] = await tx
      .select()
      .from(schema.participants)
      .where(eq(schema.participants.email, user.email.toLowerCase()))
      .limit(1);
    if (!participant) return null;
    return buildBundleFromParticipantRow(tx, participant, "staff_session");
  });

  if (matched) return matched;

  return {
    authReady: true,
    signedIn: true,
    authSource: "staff_session",
    participant: null,
    registrationStatus: "unregistered",
    counters: { totalEvents: 0, completedEvents: 0, remainingEvents: 0 },
    teamName: null,
    teamMembers: [],
    registeredSlugs: [],
    registeredEventTitles: [],
    eventStatuses: [],
    pass: null,
    attendance: [],
    achievements: [],
  };
}

export async function requireParticipantBundleOrRedirect(
  nextPath: string
): Promise<AuthenticatedParticipantBundle> {
  const bundle = await getAuthenticatedParticipantBundle();
  if (!bundle.signedIn) {
    redirect(`/login?next=${encodeURIComponent(nextPath)}`);
  }
  return bundle;
}
