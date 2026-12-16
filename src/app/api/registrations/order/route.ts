import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { and, eq, gt } from "drizzle-orm";
import {
  calculateRegistrationFeePaise,
  formatInrFromPaise,
  MAX_EVENTS_PER_PARTICIPANT,
} from "@/config/pricing";
import { isRegistrationClosed, siteConfig } from "@/config/site";
import { isDatabaseConfigured } from "@/db";
import { withRlsContext } from "@/db/rls";
import * as schema from "@/db/schema";
import { extractClientIpHash, hashIpAddress } from "@/lib/audit";
import {
  evaluateEventRegistrationAvailability,
  resolveParticipationMode,
} from "@/lib/deadlines";
import { getEnv } from "@/lib/env";
import { verifyTurnstileToken } from "@/lib/lookup";
import { getPaymentGateway } from "@/lib/payments/razorpay";
import { loadPublicEvents } from "@/lib/public-data";
import { checkRateLimit } from "@/lib/rate-limit";
import { checkPersistentRateLimit } from "@/lib/rate-limit-db";
import type { OrderDraftPayload } from "@/lib/registrations/draft-types";
import {
  assertCapacityAvailable,
  assertNoDuplicateParticipant,
  RegistrationConflictError,
} from "@/lib/registrations/fulfill";
import {
  createOrderPayloadSchema,
  normalizeDob,
  normalizeIndianMobile,
  ORDER_HOLD_MINUTES,
} from "@/lib/registrations/schemas";
import { analyzeScheduleConflicts } from "@/lib/shortlist";

export async function POST(request: Request) {
  const rawIp = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const ipHash = hashIpAddress(rawIp) || "local";

  if (isDatabaseConfigured()) {
    const rl = await checkPersistentRateLimit({
      bucketKey: `order_ip:${ipHash}`,
      limit: 12,
      windowSeconds: 60,
    });
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Too many payment attempts. Please wait a minute and retry." },
        { status: 429, headers: { "Cache-Control": "no-store" } }
      );
    }
  } else {
    const memRl = checkRateLimit(`order:${rawIp}`, 12, 60_000);
    if (!memRl.allowed) {
      return NextResponse.json(
        { error: "Too many payment attempts. Please wait a minute and retry." },
        { status: 429, headers: { "Cache-Control": "no-store" } }
      );
    }
  }

  const now = new Date();
  if (isRegistrationClosed(now)) {
    return NextResponse.json(
      {
        error: `Registrations closed on ${siteConfig.registrationDeadline.display} (IST).`,
        code: "REGISTRATIONS_CLOSED",
      },
      { status: 403, headers: { "Cache-Control": "no-store" } }
    );
  }

  const body = await request.json().catch(() => null);
  if (!body) {
    return NextResponse.json(
      { error: "Invalid JSON payload." },
      { status: 400, headers: { "Cache-Control": "no-store" } }
    );
  }

  const env = getEnv();
  const parsed = createOrderPayloadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed.", details: parsed.error.flatten() },
      { status: 400, headers: { "Cache-Control": "no-store" } }
    );
  }

  const data = parsed.data;
  const turnstile = await verifyTurnstileToken(data.turnstileToken, rawIp);
  if (!turnstile.ok) {
    return NextResponse.json(
      { error: turnstile.error || "Security verification failed." },
      { status: 400, headers: { "Cache-Control": "no-store" } }
    );
  }

  const normalizedMobile = normalizeIndianMobile(data.mobile);
  const normalizedDob = normalizeDob(data.dob);
  if (!normalizedMobile || !normalizedDob) {
    return NextResponse.json({ error: "Invalid mobile number or date of birth." }, { status: 400 });
  }

  const uniqueSlugs = Array.from(new Set(data.eventSlugs));
  if (uniqueSlugs.length !== data.eventSlugs.length) {
    return NextResponse.json(
      { error: "Each competition can only be selected once." },
      { status: 400 }
    );
  }
  if (uniqueSlugs.length < 1 || uniqueSlugs.length > MAX_EVENTS_PER_PARTICIPANT) {
    return NextResponse.json(
      {
        error: `Select between 1 and ${MAX_EVENTS_PER_PARTICIPANT} competitions.`,
      },
      { status: 400 }
    );
  }

  const availableEvents = await loadPublicEvents();
  const selectedEvents = uniqueSlugs
    .map((slug) => availableEvents.find((e) => e.slug === slug))
    .filter((e): e is (typeof availableEvents)[number] => Boolean(e));

  if (selectedEvents.length !== uniqueSlugs.length) {
    return NextResponse.json(
      { error: "One or more selected competitions are invalid." },
      { status: 400 }
    );
  }

  // Server-clock per-event deadline & availability check
  for (const ev of selectedEvents) {
    const chosenMode = resolveParticipationMode(ev, data.eventModes?.[ev.slug]);
    const availability = evaluateEventRegistrationAvailability(ev, {
      chosenMode,
      now,
    });
    if (!availability.open) {
      return NextResponse.json(
        {
          error: availability.reason ?? `Registration is closed for ${ev.title}.`,
          code: "EVENT_REGISTRATION_CLOSED",
          closedEventSlug: ev.slug,
        },
        { status: 409 }
      );
    }
  }

  // Schedule clashes are warned on UI, never silently blocked
  const conflicts = analyzeScheduleConflicts(selectedEvents, 15);
  const scheduleWarnings = conflicts.conflicts.map((c) => c.message);

  // Validate team count when a team event (or hybrid chosen as group) is included
  const groupEvents = selectedEvents.filter((ev) => {
    const chosenMode = resolveParticipationMode(ev, data.eventModes?.[ev.slug]);
    return chosenMode === "group";
  });
  for (const groupEv of groupEvents) {
    const teamCount = 1 + data.teamMembers.length;
    if (teamCount < groupEv.teamSize.min || teamCount > groupEv.teamSize.max) {
      return NextResponse.json(
        {
          error: `${groupEv.title} requires ${groupEv.teamSize.min}–${groupEv.teamSize.max} total participants (including leader).`,
        },
        { status: 400 }
      );
    }
  }

  // Strict server-side flat fee recomputation (D1: ₹531 ONLY)
  const pricing = calculateRegistrationFeePaise({
    eventCount: uniqueSlugs.length,
    maxEvents: MAX_EVENTS_PER_PARTICIPANT,
  });
  const formattedTotal = formatInrFromPaise(pricing.totalPaise);

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      {
        error: "Server database is not provisioned yet.",
        code: "DB_UNCONFIGURED",
      },
      { status: 503 }
    );
  }

  // Validate approved & active college before gateway/order creation
  const approvedCollege = await withRlsContext({ role: "anon" }, async (tx) => {
    const [row] = await tx
      .select({
        id: schema.colleges.id,
        status: schema.colleges.status,
        active: schema.colleges.active,
      })
      .from(schema.colleges)
      .where(eq(schema.colleges.id, data.collegeId))
      .limit(1);
    return row ?? null;
  });

  if (!approvedCollege || approvedCollege.status !== "approved" || approvedCollege.active === false) {
    return NextResponse.json(
      {
        error:
          "Selected college is not on the approved colleges list. Contact the helpline if your college isn't listed.",
        code: "INVALID_COLLEGE",
      },
      { status: 400 }
    );
  }

  const gateway = getPaymentGateway();
  if (!gateway.isConfigured() || !env.ENABLE_PAYMENTS) {
    return NextResponse.json(
      {
        error:
          "Online payment gateway is pending TEST/LIVE API keys from the organisers. No payment order was created.",
        code: "GATEWAY_UNCONFIGURED",
        amountPaise: pricing.totalPaise,
        formattedTotal,
      },
      { status: 503 }
    );
  }

  try {
    const ipHashExtracted = await extractClientIpHash();
    const created = await withRlsContext({ role: "system_worker" }, async (tx) => {
      // Idempotency check against double-click/refresh duplicate orders
      if (data.idempotencyKey) {
        const [existingOrder] = await tx
          .select()
          .from(schema.orders)
          .where(
            and(
              eq(schema.orders.idempotencyKey, data.idempotencyKey),
              eq(schema.orders.status, "created"),
              gt(schema.orders.expiresAt, now)
            )
          )
          .limit(1);
        if (existingOrder?.gatewayOrderId) {
          return {
            orderId: existingOrder.id,
            gatewayOrderId: existingOrder.gatewayOrderId,
            gatewayKeyId: gateway.getPublicKeyId(),
            mode: gateway.getMode(),
            amountPaise: existingOrder.amountPaise,
            basePaise: existingOrder.amountPaise,
            extraPaise: 0,
            formattedTotal: formatInrFromPaise(existingOrder.amountPaise),
            currency: "INR" as const,
            expiresAt: existingOrder.expiresAt.toISOString(),
            scheduleWarnings,
          };
        }
      }

      await assertNoDuplicateParticipant(tx, normalizedMobile, normalizedDob, data.fullName);
      await assertCapacityAvailable(tx, uniqueSlugs);

      // Strict approved & active college verification
      const [colRow] = await tx
        .select({
          id: schema.colleges.id,
          name: schema.colleges.name,
          status: schema.colleges.status,
          active: schema.colleges.active,
        })
        .from(schema.colleges)
        .where(eq(schema.colleges.id, data.collegeId))
        .limit(1);

      if (!colRow || colRow.status !== "approved" || colRow.active === false) {
        throw new RegistrationConflictError(
          "INVALID_COLLEGE",
          "Selected college is not on the approved colleges list. Contact the helpline if your college isn't listed.",
          400
        );
      }

      const resolvedEventModes: Record<string, "individual" | "group"> = {};
      for (const ev of selectedEvents) {
        resolvedEventModes[ev.slug] = resolveParticipationMode(ev, data.eventModes?.[ev.slug]);
      }

      const draftPayload: OrderDraftPayload = {
        fullName: data.fullName.trim(),
        dob: normalizedDob,
        mobile: normalizedMobile,
        gender: data.gender,
        email: data.email?.trim() ? data.email.trim().toLowerCase() : null,
        collegeId: colRow.id,
        collegeName: colRow.name,
        department: data.department.trim(),
        yearOfStudy: data.yearOfStudy.trim(),
        registerNumber: data.registerNumber?.trim() || null,
        photoPath: data.photoPath?.trim() || null,
        eventSlugs: uniqueSlugs,
        eventModes: resolvedEventModes,
        teamName: data.teamName?.trim() || null,
        teamMembers: data.teamMembers.map((m) => ({
          fullName: m.fullName.trim(),
          mobile: normalizeIndianMobile(m.mobile) ?? m.mobile.trim(),
          collegeName: m.collegeName?.trim() || colRow.name,
        })),
        consentVersion: data.consentVersion,
      };

      const receipt = `TRC27_${crypto.randomBytes(6).toString("hex").toUpperCase()}`;
      const gatewayOrder = await gateway.createOrder({
        amountPaise: pricing.totalPaise,
        currency: "INR",
        receipt,
        notes: {
          fest: "TRACES_27",
          eventCount: String(uniqueSlugs.length),
          mode: gateway.getMode(),
        },
      });

      const expiresAt = new Date(Date.now() + ORDER_HOLD_MINUTES * 60_000);
      const [orderRow] = await tx
        .insert(schema.orders)
        .values({
          amountPaise: pricing.totalPaise,
          currency: "INR",
          gateway: gateway.name,
          gatewayOrderId: gatewayOrder.gatewayOrderId,
          idempotencyKey: data.idempotencyKey ?? null,
          status: "created",
          expiresAt,
          draftPayload: draftPayload as unknown as Record<string, unknown>,
        })
        .returning({ id: schema.orders.id });

      await tx.insert(schema.auditLog).values({
        action: "payment_order_created",
        entity: "orders",
        entityId: gatewayOrder.gatewayOrderId,
        afterJson: {
          amountPaise: pricing.totalPaise,
          eventCount: uniqueSlugs.length,
          mode: gateway.getMode(),
        },
        ipHash: ipHashExtracted,
      });

      return {
        orderId: orderRow?.id ?? gatewayOrder.gatewayOrderId,
        gatewayOrderId: gatewayOrder.gatewayOrderId,
        gatewayKeyId: gateway.getPublicKeyId(),
        mode: gateway.getMode(),
        amountPaise: pricing.totalPaise,
        basePaise: pricing.baseFeePaise,
        extraPaise: 0,
        formattedTotal,
        currency: "INR" as const,
        expiresAt: expiresAt.toISOString(),
        scheduleWarnings,
      };
    });

    return NextResponse.json(created, { status: 201 });
  } catch (err) {
    if (err instanceof RegistrationConflictError) {
      return NextResponse.json(
        { error: err.message, code: err.code },
        { status: err.statusCode }
      );
    }
    return NextResponse.json(
      { error: "Unable to create payment order at the moment." },
      { status: 500 }
    );
  }
}
