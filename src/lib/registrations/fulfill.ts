import { and, eq, gt, inArray, lte, ne, sql } from "drizzle-orm";
import {
  calculateRegistrationFeePaise,
  formatInrFromPaise,
} from "@/config/pricing";
import { eventsData } from "@/data/events";
import { withRlsContext, type RlsDb } from "@/db/rls";
import * as schema from "@/db/schema";
import { getEnv } from "@/lib/env";
import { allocateUniquePublicId } from "@/lib/participant-id";
import { signPassPayload } from "@/lib/pass";
import { sendOptionalConfirmationEmail } from "@/lib/email";
import type { OrderDraftPayload } from "./draft-types";

export class RegistrationConflictError extends Error {
  constructor(
    public readonly code:
      | "DUPLICATE_PARTICIPANT"
      | "CAPACITY_FULL"
      | "AMOUNT_MISMATCH"
      | "ORDER_NOT_FOUND"
      | "ORDER_EXPIRED",
    message: string,
    public readonly statusCode: 400 | 404 | 409 = 409
  ) {
    super(message);
    this.name = "RegistrationConflictError";
  }
}

export async function assertNoDuplicateParticipant(
  tx: RlsDb,
  mobile: string,
  dob: string,
  fullName: string
): Promise<void> {
  const existing = await tx
    .select({
      id: schema.participants.id,
      publicId: schema.participants.publicId,
      participantCode: schema.participants.participantCode,
    })
    .from(schema.participants)
    .where(
      and(
        eq(schema.participants.phone, mobile),
        eq(schema.participants.dob, dob),
        sql`lower(trim(${schema.participants.fullName})) = ${fullName.trim().toLowerCase()}`
      )
    )
    .limit(1);

  if (existing.length > 0) {
    const idDisplay = existing[0]?.publicId || existing[0]?.participantCode || "on file";
    throw new RegistrationConflictError(
      "DUPLICATE_PARTICIPANT",
      `A confirmed registration already exists for these details (${idDisplay}). Use Participant Lookup to view your pass.`,
      409
    );
  }
}

export async function assertCapacityAvailable(
  tx: RlsDb,
  eventSlugs: string[],
  excludeOrderId?: string
): Promise<void> {
  const now = new Date();
  // Expire elapsed 15-minute reservation holds before evaluating available capacity
  await tx
    .update(schema.orders)
    .set({ status: "expired", updatedAt: now })
    .where(and(eq(schema.orders.status, "created"), lte(schema.orders.expiresAt, now)));

  const activeOrders = await tx
    .select({
      id: schema.orders.id,
      draftPayload: schema.orders.draftPayload,
    })
    .from(schema.orders)
    .where(
      and(
        eq(schema.orders.status, "created"),
        gt(schema.orders.expiresAt, now),
        excludeOrderId ? ne(schema.orders.id, excludeOrderId) : sql`true`
      )
    );

  const holdCounts = new Map<string, number>();
  for (const ord of activeOrders) {
    const slugs = (ord.draftPayload as Partial<OrderDraftPayload> | null)?.eventSlugs ?? [];
    for (const s of slugs) {
      holdCounts.set(s, (holdCounts.get(s) ?? 0) + 1);
    }
  }

  for (const slug of eventSlugs) {
    const [evRow] = await tx
      .select({
        slug: schema.events.slug,
        title: schema.events.title,
        maxParticipants: schema.events.maxParticipants,
        maxCapacity: schema.events.maxCapacity,
        registrationOpen: schema.events.registrationOpen,
      })
      .from(schema.events)
      .where(eq(schema.events.slug, slug))
      .limit(1);

    if (evRow && evRow.registrationOpen === false) {
      throw new RegistrationConflictError(
        "CAPACITY_FULL",
        `Registration is currently closed for ${evRow.title}.`,
        409
      );
    }

    const cap = evRow?.maxParticipants ?? evRow?.maxCapacity ?? null;
    if (cap !== null && cap > 0) {
      const regCountRes = await tx
        .select({ count: sql<number>`count(*)::int` })
        .from(schema.eventRegistrations)
        .where(
          and(
            eq(schema.eventRegistrations.eventSlug, slug),
            ne(schema.eventRegistrations.status, "disqualified")
          )
        );
      const confirmed = regCountRes[0]?.count ?? 0;
      const held = holdCounts.get(slug) ?? 0;
      if (confirmed + held >= cap) {
        throw new RegistrationConflictError(
          "CAPACITY_FULL",
          `${evRow?.title ?? slug} has reached maximum participant capacity.`,
          409
        );
      }
    }
  }
}

export interface FulfillPaidOrderInput {
  gatewayOrderId: string;
  gatewayPaymentId: string;
  gatewayEventId?: string | null;
  paidAmountPaise?: number | null;
  ipHash?: string | null;
}

export interface FulfillPaidOrderResult {
  alreadyFulfilled: boolean;
  publicId: string;
  participantName: string;
  collegeName: string;
  eventSlugs: string[];
  eventTitles: string[];
  amountPaise: number;
  formattedAmount: string;
  gatewayPaymentId: string;
  gatewayOrderId: string;
}

export async function fulfillPaidOrder(
  input: FulfillPaidOrderInput
): Promise<FulfillPaidOrderResult> {
  const env = getEnv();

  const result = await withRlsContext({ role: "system_worker" }, async (tx, client) => {
    const lockRes = await client.query<{
      id: string;
      amount_paise: number;
      status: string;
      expires_at: Date;
      draft_payload: OrderDraftPayload;
      participant_id: number | null;
    }>(
      `SELECT id, amount_paise, status, expires_at, draft_payload, participant_id
       FROM public.orders
       WHERE gateway_order_id = $1
       FOR UPDATE`,
      [input.gatewayOrderId]
    );

    const lockedOrder = lockRes.rows[0];
    if (!lockedOrder) {
      throw new RegistrationConflictError(
        "ORDER_NOT_FOUND",
        "Matching payment order record not found.",
        404
      );
    }

    const draft = lockedOrder.draft_payload;
    if (!draft || !Array.isArray(draft.eventSlugs) || draft.eventSlugs.length === 0) {
      throw new RegistrationConflictError("ORDER_NOT_FOUND", "Order payload incomplete.", 400);
    }

    if (
      typeof input.paidAmountPaise === "number" &&
      input.paidAmountPaise !== lockedOrder.amount_paise
    ) {
      throw new RegistrationConflictError(
        "AMOUNT_MISMATCH",
        `Paid amount (${input.paidAmountPaise}) does not match server order amount (${lockedOrder.amount_paise}).`,
        400
      );
    }

    const expectedPricing = calculateRegistrationFeePaise({
      eventCount: draft.eventSlugs.length,
      maxEvents: env.MAX_EVENTS_PER_PARTICIPANT,
    });
    if (expectedPricing.totalPaise !== lockedOrder.amount_paise) {
      throw new RegistrationConflictError(
        "AMOUNT_MISMATCH",
        "Order amount failed server pricing verification.",
        400
      );
    }

    // Idempotent check if already paid/fulfilled
    if (lockedOrder.status === "paid" && lockedOrder.participant_id) {
      const [existingParticipant] = await tx
        .select()
        .from(schema.participants)
        .where(eq(schema.participants.id, lockedOrder.participant_id))
        .limit(1);

      if (existingParticipant) {
        const eventTitles = draft.eventSlugs.map(
          (slug) => eventsData.find((e) => e.slug === slug)?.title ?? slug
        );
        return {
          alreadyFulfilled: true,
          publicId: existingParticipant.publicId || existingParticipant.participantCode,
          participantName: existingParticipant.fullName,
          collegeName: existingParticipant.collegeName,
          eventSlugs: draft.eventSlugs,
          eventTitles,
          amountPaise: lockedOrder.amount_paise,
          formattedAmount: formatInrFromPaise(lockedOrder.amount_paise),
          gatewayPaymentId: input.gatewayPaymentId,
          gatewayOrderId: input.gatewayOrderId,
          emailToNotify: null as string | null,
        };
      }
    }

    await assertNoDuplicateParticipant(tx, draft.mobile, draft.dob, draft.fullName);
    await assertCapacityAvailable(tx, draft.eventSlugs, lockedOrder.id);

    // Resolve or create pending college
    let resolvedCollegeId = draft.collegeId ?? null;
    let resolvedCollegeName = draft.collegeName;
    if (!resolvedCollegeId && draft.collegeOther) {
      const cleanOther = draft.collegeOther.trim();
      const [existingCollege] = await tx
        .select({ id: schema.colleges.id, name: schema.colleges.name })
        .from(schema.colleges)
        .where(sql`lower(trim(coalesce(${schema.colleges.canonicalName}, ${schema.colleges.name}))) = ${cleanOther.toLowerCase()}`)
        .limit(1);

      if (existingCollege) {
        resolvedCollegeId = existingCollege.id;
        resolvedCollegeName = existingCollege.name;
      } else {
        const [insertedCollege] = await tx
          .insert(schema.colleges)
          .values({
            name: cleanOther,
            canonicalName: cleanOther,
            status: "pending",
            verified: false,
          })
          .returning({ id: schema.colleges.id, name: schema.colleges.name });
        resolvedCollegeId = insertedCollege?.id ?? null;
        resolvedCollegeName = insertedCollege?.name ?? cleanOther;
      }
    }

    // Allocate permanent L3 CSPRNG ID with SQLSTATE 23505 collision retry
    let participant: typeof schema.participants.$inferSelect | undefined;
    for (let attempt = 0; attempt < 8; attempt += 1) {
      const publicId = await allocateUniquePublicId(tx, env.ID_DIGITS);
      try {
        const [inserted] = await tx
          .insert(schema.participants)
          .values({
            publicId,
            participantCode: publicId,
            fullName: draft.fullName,
            dob: draft.dob,
            email: draft.email || null,
            phone: draft.mobile,
            collegeId: resolvedCollegeId,
            collegeName: resolvedCollegeName,
            department: draft.department,
            yearOfStudy: draft.yearOfStudy,
            entitlement: "tiered",
            source: "web",
            consentVersion: draft.consentVersion,
            consentAt: new Date(),
          })
          .returning();
        participant = inserted;
        break;
      } catch (err) {
        const pgCode = (err as { code?: string }).code;
        if (pgCode === "23505" && attempt < 7) continue;
        throw err;
      }
    }

    if (!participant || !participant.publicId) {
      throw new Error("Unable to persist participant with unique ID.");
    }

    const totalInr = Math.round(lockedOrder.amount_paise / 100);
    const [reg] = await tx
      .insert(schema.registrations)
      .values({
        regCode: participant.publicId,
        leaderParticipantId: participant.id,
        primaryEventSlug: draft.eventSlugs[0] ?? null,
        selectedEventSlugs: draft.eventSlugs,
        teamName: draft.teamName || null,
        status: "paid",
        totalFeeInr: totalInr,
      })
      .returning();

    if (!reg) {
      throw new Error("Unable to insert registration record.");
    }

    let createdTeamId: number | null = null;
    if (draft.teamMembers && draft.teamMembers.length > 0 && draft.eventSlugs[0]) {
      const [team] = await tx
        .insert(schema.teams)
        .values({
          teamCode: `TEAM-${participant.publicId}`,
          teamName: draft.teamName?.trim() || `${participant.fullName}'s Team`,
          eventSlug: draft.eventSlugs[0],
          leaderParticipantId: participant.id,
        })
        .returning();

      createdTeamId = team?.id ?? null;
      if (team) {
        for (const member of draft.teamMembers) {
          await tx.insert(schema.teamMembers).values({
            registrationId: reg.id,
            teamId: team.id,
            fullName: member.fullName,
            email: "",
            phone: member.mobile,
            collegeName: member.collegeName || resolvedCollegeName,
            roleLabel: "Member",
          });
        }
      }
    }

    for (const slug of draft.eventSlugs) {
      await tx
        .insert(schema.eventRegistrations)
        .values({
          registrationId: reg.id,
          participantId: participant.id,
          eventSlug: slug,
          teamId: createdTeamId,
          status: "registered",
        })
        .onConflictDoNothing();
    }

    await tx
      .insert(schema.payments)
      .values({
        registrationId: reg.id,
        orderId: lockedOrder.id,
        amountInr: totalInr,
        amountPaise: lockedOrder.amount_paise,
        currency: "INR",
        provider: "razorpay",
        providerOrderId: input.gatewayOrderId,
        providerPaymentId: input.gatewayPaymentId,
        gatewayPaymentId: input.gatewayPaymentId,
        gatewayEventId: input.gatewayEventId ?? null,
        status: "paid",
        verifiedAt: new Date(),
      })
      .onConflictDoNothing();

    await tx.insert(schema.consentLog).values({
      participantId: participant.id,
      consentVersion: draft.consentVersion,
      ipHash: input.ipHash ?? null,
    });

    if (process.env.PASS_SIGNING_SECRET || process.env.BETTER_AUTH_SECRET || process.env.NODE_ENV !== "production") {
      const passCode = `PASS-${participant.publicId}`;
      const signedPayload = signPassPayload({
        passCode,
        regCode: participant.publicId,
        holderName: participant.fullName,
        issuedAt: new Date().toISOString(),
      });
      await tx
        .insert(schema.qrPasses)
        .values({
          passCode,
          participantId: participant.id,
          registrationId: reg.id,
          signedPayload,
          status: "active",
        })
        .onConflictDoNothing();
    }

    await tx
      .update(schema.orders)
      .set({
        status: "paid",
        participantId: participant.id,
        updatedAt: new Date(),
      })
      .where(eq(schema.orders.id, lockedOrder.id));

    await tx.insert(schema.auditLog).values({
      action: "registration_payment_confirmed",
      entity: "participants",
      entityId: participant.publicId,
      afterJson: {
        gatewayOrderId: input.gatewayOrderId,
        gatewayPaymentId: input.gatewayPaymentId,
        amountPaise: lockedOrder.amount_paise,
        eventSlugs: draft.eventSlugs,
      },
      ipHash: input.ipHash ?? null,
    });

    const dbTitleRows = await tx
      .select({ slug: schema.events.slug, title: schema.events.title })
      .from(schema.events)
      .where(inArray(schema.events.slug, draft.eventSlugs));
    const dbTitleMap = new Map(dbTitleRows.map((r) => [r.slug, r.title]));
    const eventTitles = draft.eventSlugs.map(
      (slug) => dbTitleMap.get(slug) ?? eventsData.find((e) => e.slug === slug)?.title ?? slug
    );

    return {
      alreadyFulfilled: false,
      publicId: participant.publicId,
      participantName: participant.fullName,
      collegeName: participant.collegeName,
      eventSlugs: draft.eventSlugs,
      eventTitles,
      amountPaise: lockedOrder.amount_paise,
      formattedAmount: formatInrFromPaise(lockedOrder.amount_paise),
      gatewayPaymentId: input.gatewayPaymentId,
      gatewayOrderId: input.gatewayOrderId,
      emailToNotify: participant.email,
    };
  });

  if (!result.alreadyFulfilled && result.emailToNotify) {
    await sendOptionalConfirmationEmail({
      to: result.emailToNotify,
      fullName: result.participantName,
      publicId: result.publicId,
      eventTitles: result.eventTitles,
      formattedAmount: result.formattedAmount,
      gatewayPaymentId: result.gatewayPaymentId,
    }).catch(() => {});
  }

  return {
    alreadyFulfilled: result.alreadyFulfilled,
    publicId: result.publicId,
    participantName: result.participantName,
    collegeName: result.collegeName,
    eventSlugs: result.eventSlugs,
    eventTitles: result.eventTitles,
    amountPaise: result.amountPaise,
    formattedAmount: result.formattedAmount,
    gatewayPaymentId: result.gatewayPaymentId,
    gatewayOrderId: result.gatewayOrderId,
  };
}
