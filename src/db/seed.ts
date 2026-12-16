import {
  ACCOMMODATION_COORDINATOR_NAME,
  DEFAULT_ACCOMMODATION_CONFIG,
} from "@/config/accommodation";
import { siteConfig } from "@/config/site";
import { eventsData, getEventStatus } from "@/data/events";
import { faqData } from "@/data/faq";
import { scheduleData } from "@/data/schedule";
import { CLUB_NAMES } from "@/data/team";
import { getDb } from "./index";
import * as schema from "./schema";

export async function seedDatabase() {
  const db = getDb();

  await db
    .insert(schema.festivalSettings)
    .values({
      key: "default",
      transitionBufferMinutes: 15,
      scoringEnabled: false,
      pointsFirst: 10,
      pointsSecond: 7,
      pointsThird: 5,
    })
    .onConflictDoNothing();

  for (const row of [
    { position: 1, label: "Winner (1st Place)", points: 10 },
    { position: 2, label: "Runner-up (2nd Place)", points: 7 },
    { position: 3, label: "Second Runner-up (3rd Place)", points: 5 },
    { position: 4, label: "Other / Special Mention", points: 2 },
  ]) {
    await db
      .insert(schema.pointsConfig)
      .values(row)
      .onConflictDoNothing();
  }

  await db
    .insert(schema.colleges)
    .values({
      name: siteConfig.college,
      canonicalName: siteConfig.college,
      city: "Madurai",
      state: "Tamil Nadu",
      collegeType: "Autonomous Engineering Institution",
      code: siteConfig.collegeShort,
      status: "approved",
      verified: true,
    })
    .onConflictDoNothing({ target: schema.colleges.canonicalName });

  const uniqueVenueNames = Array.from(
    new Set(eventsData.map((e) => e.venue).filter((v): v is string => Boolean(v && v.trim())))
  );
  const venueIdByName = new Map<string, number>();
  for (const venueName of uniqueVenueNames) {
    const slug = venueName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");
    const [inserted] = await db
      .insert(schema.venues)
      .values({
        name: venueName,
        slug,
        description: `Verified TCE campus venue for TRACES’27 events.`,
      })
      .onConflictDoUpdate({
        target: schema.venues.name,
        set: { slug },
      })
      .returning({ id: schema.venues.id, name: schema.venues.name });
    if (inserted) {
      venueIdByName.set(inserted.name, inserted.id);
    }
  }

  for (let i = 0; i < siteConfig.categories.length; i += 1) {
    const cat = siteConfig.categories[i];
    if (!cat) continue;
    await db
      .insert(schema.categories)
      .values({
        slug: cat.slug,
        name: cat.name,
        shortName: cat.shortName,
        colorToken: cat.colorToken,
        tagline: cat.tagline,
        sortOrder: i,
      })
      .onConflictDoUpdate({
        target: schema.categories.slug,
        set: {
          name: cat.name,
          shortName: cat.shortName,
          colorToken: cat.colorToken,
          tagline: cat.tagline,
          sortOrder: i,
        },
      });
  }

  for (const ev of eventsData) {
    const lifecycle = getEventStatus(ev);
    const venueId = ev.venue ? (venueIdByName.get(ev.venue) ?? null) : null;
    const startsAt = ev.startIso ? new Date(ev.startIso) : null;
    const endsAt = ev.endIso ? new Date(ev.endIso) : null;
    await db
      .insert(schema.events)
      .values({
        slug: ev.slug,
        categorySlug: ev.categorySlug,
        title: ev.title,
        tagline: ev.tagline,
        description: ev.description,
        club: ev.club ?? null,
        mode: ev.mode,
        minTeamSize: ev.teamSize.min,
        maxTeamSize: ev.teamSize.max,
        day: ev.day,
        startIso: ev.startIso ?? null,
        endIso: ev.endIso ?? null,
        startsAt,
        endsAt,
        timeDisplay: ev.timeDisplay ?? null,
        venueId,
        venueName: ev.venue ?? null,
        format: ev.format ?? null,
        duration: ev.duration ?? null,
        eligibility: ev.eligibility ?? null,
        objectives: ev.objectives ?? null,
        requiredMaterialsJson: ev.requiredMaterials ?? [],
        disqualificationJson: ev.disqualification ?? [],
        rulesJson: ev.rules,
        judgingCriteriaJson: ev.judgingCriteria ?? [],
        rulebookUrl: ev.rulebooks?.[0]?.url ?? null,
        feeInr: ev.feeInr ?? siteConfig.registrationFee.amountInr,
        registrationOpen: true,
        registrationStatus: lifecycle,
        eventStatus: lifecycle,
        isPublished: true,
      })
      .onConflictDoUpdate({
        target: schema.events.slug,
        set: {
          title: ev.title,
          tagline: ev.tagline,
          description: ev.description,
          club: ev.club ?? null,
          venueId,
          venueName: ev.venue ?? null,
          startsAt,
          endsAt,
          timeDisplay: ev.timeDisplay ?? null,
          rulesJson: ev.rules,
          updatedAt: new Date(),
        },
      });
  }

  for (const slot of scheduleData) {
    await db
      .insert(schema.schedules)
      .values({
        id: slot.id,
        day: slot.day,
        startIso: slot.startIso,
        endIso: slot.endIso,
        timeDisplay: slot.timeDisplay,
        title: slot.title,
        club: slot.club ?? null,
        categorySlug: slot.categorySlug ?? null,
        venueName: slot.venue ?? null,
        eventSlug: slot.eventSlug ?? null,
        highlight: Boolean(slot.highlight),
        statusOverride: slot.statusOverride ?? null,
      })
      .onConflictDoUpdate({
        target: schema.schedules.id,
        set: {
          title: slot.title,
          timeDisplay: slot.timeDisplay,
          venueName: slot.venue ?? null,
          highlight: Boolean(slot.highlight),
        },
      });
  }

  for (let i = 0; i < faqData.length; i += 1) {
    const f = faqData[i];
    if (!f) continue;
    await db
      .insert(schema.faqs)
      .values({
        id: f.id,
        category: f.category,
        question: f.question,
        answer: f.answer,
        sortOrder: i,
      })
      .onConflictDoUpdate({
        target: schema.faqs.id,
        set: {
          category: f.category,
          question: f.question,
          answer: f.answer,
          sortOrder: i,
        },
      });
  }

  for (let i = 0; i < CLUB_NAMES.length; i += 1) {
    const club = CLUB_NAMES[i]!;
    await db
      .insert(schema.clubRepresentatives)
      .values({
        club,
        name: "To be announced",
        designation: `${club} Club Representative`,
        photoUrl: null,
        displayOrder: i + 1,
        active: true,
      })
      .onConflictDoNothing({ target: schema.clubRepresentatives.club });
  }

  await db
    .insert(schema.accommodationConfig)
    .values({
      key: "default",
      coordinatorName: ACCOMMODATION_COORDINATOR_NAME,
      phoneDisplay: siteConfig.contact.enquiryPhone.display,
      phoneE164: siteConfig.contact.enquiryPhone.e164,
      whatsappE164: siteConfig.contact.enquiryPhone.e164.replace(/^\+/, ""),
      availabilityStatus: DEFAULT_ACCOMMODATION_CONFIG.availabilityStatus,
      roomsNote: DEFAULT_ACCOMMODATION_CONFIG.roomsNote,
      feeNote: DEFAULT_ACCOMMODATION_CONFIG.feeNote,
      checkinTimings: DEFAULT_ACCOMMODATION_CONFIG.checkinTimings,
      rulesJson: DEFAULT_ACCOMMODATION_CONFIG.rules,
      instructionsJson: DEFAULT_ACCOMMODATION_CONFIG.instructions,
    })
    .onConflictDoNothing({ target: schema.accommodationConfig.key });
}
