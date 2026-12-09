import { siteConfig } from "@/config/site";
import { eventsData, getEventStatus } from "@/data/events";
import { faqData } from "@/data/faq";
import { scheduleData } from "@/data/schedule";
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
        timeDisplay: ev.timeDisplay ?? null,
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
          venueName: ev.venue ?? null,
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
}
