import { eq } from "drizzle-orm";
import { getDb, isDatabaseConfigured } from "@/db";
import * as schema from "@/db/schema";
import { eventsData } from "@/data/events";
import { getSessionUser, isAuthConfigured } from "@/lib/auth";
import type { DigitalPassData } from "@/components/pass/DigitalPassCard";

export interface AuthenticatedParticipantBundle {
  authReady: boolean;
  signedIn: boolean;
  userEmail: string | null;
  participant: {
    id: number;
    participantCode: string;
    fullName: string;
    email: string | null;
    phone: string;
    collegeName: string;
    department: string | null;
    yearOfStudy: string | null;
    city: string | null;
    state: string | null;
    entitlement: string;
    packageLabel: string;
  } | null;
  registrationStatus: string;
  teamName: string | null;
  teamMembers: Array<{ fullName: string; collegeName: string | null }>;
  registeredSlugs: string[];
  registeredEventTitles: string[];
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

export async function getAuthenticatedParticipantBundle(): Promise<AuthenticatedParticipantBundle> {
  const authReady = isAuthConfigured() && isDatabaseConfigured();
  if (!authReady) {
    return {
      authReady: false,
      signedIn: false,
      userEmail: null,
      participant: null,
      registrationStatus: "pending",
      teamName: null,
      teamMembers: [],
      registeredSlugs: [],
      registeredEventTitles: [],
      pass: null,
      attendance: [],
      achievements: [],
    };
  }

  const user = await getSessionUser();
  if (!user) {
    return {
      authReady: true,
      signedIn: false,
      userEmail: null,
      participant: null,
      registrationStatus: "pending",
      teamName: null,
      teamMembers: [],
      registeredSlugs: [],
      registeredEventTitles: [],
      pass: null,
      attendance: [],
      achievements: [],
    };
  }

  const db = getDb();
  const [participant] = await db
    .select()
    .from(schema.participants)
    .where(eq(schema.participants.email, user.email.toLowerCase()));

  if (!participant) {
    return {
      authReady: true,
      signedIn: true,
      userEmail: user.email,
      participant: null,
      registrationStatus: "unregistered",
      teamName: null,
      teamMembers: [],
      registeredSlugs: [],
      registeredEventTitles: [],
      pass: null,
      attendance: [],
      achievements: [],
    };
  }

  const [registration] = await db
    .select()
    .from(schema.registrations)
    .where(eq(schema.registrations.leaderParticipantId, participant.id));

  const registeredSlugs = registration?.selectedEventSlugs ?? [];
  const registeredEventTitles = registeredSlugs.map(
    (s) => eventsData.find((e) => e.slug === s)?.title ?? s
  );

  const members = registration
    ? await db
        .select({
          fullName: schema.teamMembers.fullName,
          collegeName: schema.teamMembers.collegeName,
        })
        .from(schema.teamMembers)
        .where(eq(schema.teamMembers.registrationId, registration.id))
    : [];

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

  return {
    authReady: true,
    signedIn: true,
    userEmail: user.email,
    participant: {
      id: participant.id,
      participantCode: participant.participantCode,
      fullName: participant.fullName,
      email: participant.email,
      phone: participant.phone,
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
    teamName: registration?.teamName ?? null,
    teamMembers: members,
    registeredSlugs,
    registeredEventTitles,
    pass: qrPass
      ? {
          participantCode: participant.participantCode,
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
