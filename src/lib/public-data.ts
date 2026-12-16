import { unstable_cache } from "next/cache";
import { and, asc, desc, eq } from "drizzle-orm";
import { buildFeeFaqAnswer } from "@/config/pricing";
import {
  ACCOMMODATION_COORDINATOR_NAME,
  DEFAULT_ACCOMMODATION_CONFIG,
  type AccommodationConfigData,
} from "@/config/accommodation";
import { siteConfig } from "@/config/site";
import { announcementsData, type AnnouncementItem } from "@/data/announcements";
import { eventsData, type EventItem, type EventLifecycleStatus, withCoordinatorPhonePolicy } from "@/data/events";
import { faqData, type FaqCategory, type FaqEntry } from "@/data/faq";
import { scheduleData, type ScheduleSlot } from "@/data/schedule";
import { DEFAULT_CLUB_REPRESENTATIVES, type ClubRepresentative } from "@/data/team";
import { isDatabaseConfigured } from "@/db";
import { withRlsContext } from "@/db/rls";
import * as schema from "@/db/schema";

export interface PublicEventItem extends EventItem {
  maxParticipants?: number | null;
  registrationOpen?: boolean;
  coordinatorName?: string | null;
  coordinatorContact?: string | null;
}

export interface PublicVenueItem {
  id: number | null;
  slug: string;
  name: string;
  description: string | null;
  locationNote: string | null;
  photoUrl: string | null;
  mapX: number | null;
  mapY: number | null;
  events: PublicEventItem[];
  slots: ScheduleSlot[];
}

export interface ParticipatingCollegeItem {
  id: number;
  name: string;
  city: string | null;
}

export interface PublicStaffProfile {
  id: number;
  name: string;
  designation: string;
  department: string | null;
  photoUrl: string | null;
  section: string;
}

function toVenueSlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function runCachedCatalog<T>(key: string, fn: () => Promise<T>): Promise<T> {
  if (process.env.VITEST || process.env.NODE_ENV === "test") {
    return fn();
  }
  const cachedFn = unstable_cache(fn, [`traces-public-catalog-${key}`], {
    revalidate: 30,
    tags: ["public-catalog"],
  });
  return cachedFn();
}

export async function loadPublicEvents(): Promise<PublicEventItem[]> {
  return runCachedCatalog("events", _loadPublicEvents);
}

async function _loadPublicEvents(): Promise<PublicEventItem[]> {
  if (!isDatabaseConfigured()) {
    return eventsData;
  }

  try {
    const dbRows = await withRlsContext({ role: "anon" }, (tx) =>
      tx
        .select()
        .from(schema.events)
        .where(eq(schema.events.isPublished, true))
        .orderBy(asc(schema.events.day), asc(schema.events.title))
    );

    if (dbRows.length === 0) return eventsData;

    const staticBySlug = new Map(eventsData.map((e) => [e.slug, e]));
    return dbRows.map((row) => {
      const staticMatch = staticBySlug.get(row.slug);
      return {
        slug: row.slug,
        title: row.title,
        tagline: row.tagline || staticMatch?.tagline || "",
        categorySlug: row.categorySlug as EventItem["categorySlug"],
        club: row.club ?? staticMatch?.club ?? "Shristhi",
        mode: (row.mode as EventItem["mode"]) ?? "solo",
        teamSize: { min: row.minTeamSize, max: row.maxTeamSize },
        day: (row.day === 2 ? 2 : 1) as 1 | 2,
        startIso: row.startsAt?.toISOString() ?? row.startIso ?? staticMatch?.startIso,
        endIso: row.endsAt?.toISOString() ?? row.endIso ?? staticMatch?.endIso,
        timeDisplay: row.timeDisplay ?? staticMatch?.timeDisplay,
        venue: row.venueName ?? staticMatch?.venue,
        format: row.format ?? staticMatch?.format,
        duration: row.duration ?? staticMatch?.duration,
        eligibility: row.eligibility ?? staticMatch?.eligibility,
        objectives: row.objectives ?? staticMatch?.objectives,
        requiredMaterials:
          row.requiredMaterialsJson?.length ? row.requiredMaterialsJson : staticMatch?.requiredMaterials,
        disqualification:
          row.disqualificationJson?.length ? row.disqualificationJson : staticMatch?.disqualification,
        description: row.description,
        rules: row.rulesJson?.length ? row.rulesJson : (staticMatch?.rules ?? []),
        judgingCriteria:
          row.judgingCriteriaJson?.length ? row.judgingCriteriaJson : staticMatch?.judgingCriteria,
        rulebooks:
          staticMatch?.rulebooks ??
          (row.rulebookUrl
            ? [{ label: `${row.title} Rulebook`, url: row.rulebookUrl }]
            : undefined),
        coordinators: withCoordinatorPhonePolicy(staticMatch?.coordinators ?? []),
        feeInr: row.feeInr,
        prizeFirst: row.prizeFirst ?? null,
        prizeSecond: row.prizeSecond ?? null,
        prizeThird: row.prizeThird ?? null,
        prizeNotes: row.prizeNotes ?? null,
        registrationClosesAt: row.registrationClosesAt?.toISOString() ?? null,
        status: row.eventStatus as EventLifecycleStatus,
        maxParticipants: row.maxParticipants ?? row.maxCapacity ?? null,
        registrationOpen: row.registrationOpen,
        coordinatorName: row.coordinatorName ?? null,
        coordinatorContact: row.coordinatorContact ?? null,
      };
    });
  } catch {
    return eventsData;
  }
}

export async function loadPublicSchedules(): Promise<ScheduleSlot[]> {
  return runCachedCatalog("schedules", _loadPublicSchedules);
}

async function _loadPublicSchedules(): Promise<ScheduleSlot[]> {
  if (!isDatabaseConfigured()) {
    return scheduleData;
  }

  try {
    const dbRows = await withRlsContext({ role: "anon" }, (tx) =>
      tx.select().from(schema.schedules).orderBy(asc(schema.schedules.day), asc(schema.schedules.startIso))
    );
    if (dbRows.length === 0) return scheduleData;

    return dbRows.map((row) => ({
      id: row.id,
      day: (row.day === 2 ? 2 : 1) as 1 | 2,
      startIso: row.startIso,
      endIso: row.endIso,
      timeDisplay: row.timeDisplay,
      title: row.title,
      club: row.club ?? undefined,
      categorySlug: row.categorySlug as ScheduleSlot["categorySlug"],
      venue: row.venueName ?? undefined,
      eventSlug: row.eventSlug ?? undefined,
      highlight: row.highlight,
      statusOverride: (row.statusOverride as ScheduleSlot["statusOverride"]) ?? undefined,
    }));
  } catch {
    return scheduleData;
  }
}

export async function loadPublicVenues(): Promise<PublicVenueItem[]> {
  return runCachedCatalog("venues", _loadPublicVenues);
}

async function _loadPublicVenues(): Promise<PublicVenueItem[]> {
  const [events, slots] = await Promise.all([loadPublicEvents(), loadPublicSchedules()]);

  let dbVenues: Array<typeof schema.venues.$inferSelect> = [];
  if (isDatabaseConfigured()) {
    try {
      dbVenues = await withRlsContext({ role: "anon" }, (tx) =>
        tx.select().from(schema.venues).orderBy(asc(schema.venues.name))
      );
    } catch {
      dbVenues = [];
    }
  }

  const venueNames = new Set<string>([
    ...dbVenues.map((v) => v.name),
    ...slots.map((s) => s.venue).filter((v): v is string => Boolean(v)),
    ...events.map((e) => e.venue).filter((v): v is string => Boolean(v)),
  ]);

  const dbByName = new Map(dbVenues.map((v) => [v.name.toLowerCase(), v]));

  return Array.from(venueNames)
    .sort((a, b) => a.localeCompare(b))
    .map((name) => {
      const dbRow = dbByName.get(name.toLowerCase());
      const slug = dbRow?.slug || toVenueSlug(name);
      const matchingEvents = events.filter((e) => e.venue?.toLowerCase() === name.toLowerCase());
      const matchingSlots = slots.filter((s) => s.venue?.toLowerCase() === name.toLowerCase());
      return {
        id: dbRow?.id ?? null,
        slug,
        name,
        description: dbRow?.description ?? dbRow?.locationDescription ?? null,
        locationNote: dbRow?.locationNote ?? dbRow?.zone ?? null,
        photoUrl: dbRow?.photoUrl ?? null,
        mapX: dbRow?.mapX ?? null,
        mapY: dbRow?.mapY ?? null,
        events: matchingEvents,
        slots: matchingSlots,
      };
    });
}

export async function loadParticipatingColleges(): Promise<ParticipatingCollegeItem[]> {
  return runCachedCatalog("colleges", _loadParticipatingColleges);
}

async function _loadParticipatingColleges(): Promise<ParticipatingCollegeItem[]> {
  if (!isDatabaseConfigured()) return [];
  try {
    return await withRlsContext({ role: "anon" }, (tx) =>
      tx
        .select({
          id: schema.colleges.id,
          name: schema.colleges.name,
          city: schema.colleges.city,
        })
        .from(schema.colleges)
        .where(and(eq(schema.colleges.status, "approved"), eq(schema.colleges.active, true)))
        .orderBy(asc(schema.colleges.name))
    );
  } catch {
    return [];
  }
}

export async function loadPublishedAnnouncements(): Promise<AnnouncementItem[]> {
  return runCachedCatalog("announcements", _loadPublishedAnnouncements);
}

async function _loadPublishedAnnouncements(): Promise<AnnouncementItem[]> {
  if (!isDatabaseConfigured()) return announcementsData;
  try {
    const rows = await withRlsContext({ role: "anon" }, (tx) =>
      tx
        .select()
        .from(schema.announcements)
        .where(eq(schema.announcements.published, true))
        .orderBy(desc(schema.announcements.publishedAt))
        .limit(10)
    );
    if (rows.length === 0) return announcementsData;
    return rows.map((r) => ({
      id: r.id,
      title: r.title,
      message: r.body,
      severity: (r.severity as AnnouncementItem["severity"]) ?? "info",
      publishedAtIso: r.publishedAt?.toISOString() ?? new Date().toISOString(),
    }));
  } catch {
    return announcementsData;
  }
}

export async function loadPublicTeamProfiles(): Promise<PublicStaffProfile[]> {
  return runCachedCatalog("team", _loadPublicTeamProfiles);
}

async function _loadPublicTeamProfiles(): Promise<PublicStaffProfile[]> {
  if (!isDatabaseConfigured()) return [];
  try {
    return await withRlsContext({ role: "anon" }, (tx) =>
      tx
        .select({
          id: schema.teamProfiles.id,
          name: schema.teamProfiles.name,
          designation: schema.teamProfiles.designation,
          department: schema.teamProfiles.department,
          photoUrl: schema.teamProfiles.photoUrl,
          section: schema.teamProfiles.section,
        })
        .from(schema.teamProfiles)
        .where(eq(schema.teamProfiles.isPublic, true))
        .orderBy(asc(schema.teamProfiles.displayOrder), asc(schema.teamProfiles.id))
    );
  } catch {
    return [];
  }
}

export async function loadPublicFaqs(gstInclusive = false): Promise<FaqEntry[]> {
  return runCachedCatalog(`faqs-${gstInclusive ? "gst" : "base"}`, () =>
    _loadPublicFaqs(gstInclusive)
  );
}

async function _loadPublicFaqs(gstInclusive = false): Promise<FaqEntry[]> {
  const canonicalById: Record<string, string> = {
    eligibility: [
      `${siteConfig.name} is a ${siteConfig.subtitle.toLowerCase()}`,
      siteConfig.faqPolicies.openAcrossIndia.verified
        ? ` ${siteConfig.faqPolicies.openAcrossIndia.statement}.`
        : " hosted for visiting college contingents.",
      siteConfig.faqPolicies.collegeIdRequired.verified
        ? ` ${siteConfig.faqPolicies.collegeIdRequired.statement}`
        : " Institutional verification and reporting instructions will be confirmed in official organiser notices.",
    ].join(""),
    fee: buildFeeFaqAnswer(gstInclusive),
    "when-where": siteConfig.faqPolicies.checkInTimePlace.verified
      ? `${siteConfig.name} takes place on ${siteConfig.dates.display} at ${siteConfig.venueFull}. Day 1 registration check-in opens at ${siteConfig.faqPolicies.checkInTimePlace.time} at ${siteConfig.faqPolicies.checkInTimePlace.place}.`
      : `${siteConfig.name} takes place on ${siteConfig.dates.display} at ${siteConfig.venueFull}. Gate check-in timing and desk location will be confirmed by ${siteConfig.presentedBy}.`,
    "how-to-register": `Use the official Register link or scan the registration QR code on this site before ${siteConfig.registrationDeadline.display}.`,
    deadline: `Registrations close on ${siteConfig.registrationDeadline.display} (end of day IST).`,
    enquiries: `For enquiries, call ${siteConfig.contact.enquiryPhone.display}, email ${siteConfig.contact.email}, or message ${siteConfig.contact.instagram.handle} on Instagram.`,
  };

  if (!isDatabaseConfigured()) {
    return faqData.map((item) => ({
      ...item,
      answer: canonicalById[item.id] ?? item.answer,
    }));
  }

  try {
    const dbRows = await withRlsContext({ role: "anon" }, (tx) =>
      tx
        .select()
        .from(schema.faqs)
        .orderBy(asc(schema.faqs.sortOrder), asc(schema.faqs.id))
    );
    if (dbRows.length === 0) {
      return faqData.map((item) => ({
        ...item,
        answer: canonicalById[item.id] ?? item.answer,
      }));
    }
    return dbRows.map((row) => ({
      id: row.id,
      category: row.category as FaqCategory,
      question: row.question,
      answer: canonicalById[row.id] ?? row.answer,
    }));
  } catch {
    return faqData.map((item) => ({
      ...item,
      answer: canonicalById[item.id] ?? item.answer,
    }));
  }
}

export async function loadClubRepresentatives(): Promise<ClubRepresentative[]> {
  return runCachedCatalog("club-reps", _loadClubRepresentatives);
}

async function _loadClubRepresentatives(): Promise<ClubRepresentative[]> {
  if (!isDatabaseConfigured()) return DEFAULT_CLUB_REPRESENTATIVES;
  try {
    const rows = await withRlsContext({ role: "anon" }, (tx) =>
      tx
        .select()
        .from(schema.clubRepresentatives)
        .where(eq(schema.clubRepresentatives.active, true))
        .orderBy(asc(schema.clubRepresentatives.displayOrder), asc(schema.clubRepresentatives.club))
    );
    if (rows.length === 0) return DEFAULT_CLUB_REPRESENTATIVES;
    return rows.map((r) => ({
      id: r.id,
      club: r.club,
      name: r.name,
      designation: r.designation,
      photoUrl: r.photoUrl,
      displayOrder: r.displayOrder,
      active: r.active,
    }));
  } catch {
    return DEFAULT_CLUB_REPRESENTATIVES;
  }
}

export async function loadAccommodationConfig(): Promise<AccommodationConfigData> {
  return runCachedCatalog("accommodation", _loadAccommodationConfig);
}

async function _loadAccommodationConfig(): Promise<AccommodationConfigData> {
  if (!isDatabaseConfigured()) return DEFAULT_ACCOMMODATION_CONFIG;
  try {
    const [row] = await withRlsContext({ role: "anon" }, (tx) =>
      tx
        .select()
        .from(schema.accommodationConfig)
        .where(eq(schema.accommodationConfig.key, "default"))
        .limit(1)
    );
    if (!row) return DEFAULT_ACCOMMODATION_CONFIG;
    return {
      coordinatorName: ACCOMMODATION_COORDINATOR_NAME,
      phoneDisplay: siteConfig.contact.enquiryPhone.display,
      phoneTel: siteConfig.contact.enquiryPhone.tel,
      whatsappUrl: `https://wa.me/${siteConfig.contact.enquiryPhone.e164.replace(/^\+/, "")}`,
      availabilityStatus: row.availabilityStatus ?? null,
      roomsNote: row.roomsNote ?? null,
      feeNote: row.feeNote ?? null,
      checkinTimings: row.checkinTimings ?? null,
      rules: Array.isArray(row.rulesJson) ? row.rulesJson : [],
      instructions:
        Array.isArray(row.instructionsJson) && row.instructionsJson.length > 0
          ? row.instructionsJson
          : DEFAULT_ACCOMMODATION_CONFIG.instructions,
    };
  } catch {
    return DEFAULT_ACCOMMODATION_CONFIG;
  }
}
