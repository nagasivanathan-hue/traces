import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { calculateRegistrationFeePaise, formatInrFromPaise } from "@/config/pricing";
import { isRegistrationClosed, siteConfig } from "@/config/site";
import { isDatabaseConfigured } from "@/db";
import { withRlsContext } from "@/db/rls";
import * as schema from "@/db/schema";
import { extractClientIpHash, hashIpAddress } from "@/lib/audit";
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

  if (isRegistrationClosed()) {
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
  if (uniqueSlugs.length < 1 || uniqueSlugs.length > env.MAX_EVENTS_PER_PARTICIPANT) {
    return NextResponse.json(
      {
        error: `Select between 1 and ${env.MAX_EVENTS_PER_PARTICIPANT} competitions.`,
      },
      { status: 400 }
    );
  }

  const availableEvents = await loadPublicEvents();
  const selectedEvents = uniqueSlugs
    .map((slug) => availableEvents.find((e) => e.slug === slug))
    .filter((e): e is (typeof availableEvents)[number] => Boolean(e));

  if (selectedEvents.length !== uniqueSlugs.length) {
    return NextResponse.json({ error: "One or more selected competitions are invalid." }, { status: 400 });
  }

  const closedEvent = selectedEvents.find((e) => e.registrationOpen === false);
  if (closedEvent) {
    return NextResponse.json(
      { error: `Registration is currently closed for ${closedEvent.title}.` },
      { status: 409 }
    );
  }

  // Block time-clashing competitions server-side
  const conflicts = analyzeScheduleConflicts(selectedEvents, 15);
  if (conflicts.overlaps.length > 0) {
    return NextResponse.json(
      {
        error: "Selected events overlap in timing. Remove conflicting competitions to continue.",
        code: "SCHEDULE_CONFLICT",
      },
      { status: 409 }
    );
  }

  // Validate team count when a team event is included
  const primaryTeamEvent = selectedEvents.find((e) => e.mode === "team" || e.teamSize.max > 1);
  if (primaryTeamEvent && primaryTeamEvent.mode === "team") {
    const teamCount = 1 + data.teamMembers.length;
    if (
      teamCount < primaryTeamEvent.teamSize.min ||
      teamCount > primaryTeamEvent.teamSize.max
    ) {
      return NextResponse.json(
        {
          error: `${primaryTeamEvent.title} requires ${primaryTeamEvent.teamSize.min}–${primaryTeamEvent.teamSize.max} total participants.`,
        },
        { status: 400 }
      );
    }
  }

  // Strict server-side fee recomputation (L1)
  const pricing = calculateRegistrationFeePaise({
    eventCount: uniqueSlugs.length,
    maxEvents: env.MAX_EVENTS_PER_PARTICIPANT,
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
    const ipHash = await extractClientIpHash();
    const created = await withRlsContext({ role: "system_worker" }, async (tx) => {
      await assertNoDuplicateParticipant(tx, normalizedMobile, normalizedDob, data.fullName);
      await assertCapacityAvailable(tx, uniqueSlugs);

      let collegeName = data.collegeOther?.trim() || "";
      let resolvedCollegeId: number | null = data.collegeId ?? null;
      if (resolvedCollegeId) {
        const [colRow] = await tx
          .select({ id: schema.colleges.id, name: schema.colleges.name })
          .from(schema.colleges)
          .where(eq(schema.colleges.id, resolvedCollegeId))
          .limit(1);
        if (!colRow) {
          resolvedCollegeId = null;
        } else {
          collegeName = colRow.name;
        }
      }
      if (!collegeName) {
        throw new RegistrationConflictError("ORDER_NOT_FOUND", "Valid college selection required.", 400);
      }

      const draftPayload: OrderDraftPayload = {
        fullName: data.fullName.trim(),
        dob: normalizedDob,
        mobile: normalizedMobile,
        email: data.email?.trim() ? data.email.trim().toLowerCase() : null,
        collegeId: resolvedCollegeId,
        collegeOther: resolvedCollegeId ? null : collegeName,
        collegeName,
        department: data.department.trim(),
        yearOfStudy: data.yearOfStudy.trim(),
        eventSlugs: uniqueSlugs,
        teamName: data.teamName?.trim() || null,
        teamMembers: data.teamMembers.map((m) => ({
          fullName: m.fullName.trim(),
          mobile: normalizeIndianMobile(m.mobile) ?? m.mobile.trim(),
          collegeName: m.collegeName?.trim() || collegeName,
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
        ipHash,
      });

      return {
        orderId: orderRow?.id ?? gatewayOrder.gatewayOrderId,
        gatewayOrderId: gatewayOrder.gatewayOrderId,
        gatewayKeyId: gateway.getPublicKeyId(),
        mode: gateway.getMode(),
        amountPaise: pricing.totalPaise,
        basePaise: pricing.baseFeePaise,
        extraPaise: pricing.extraFeePaise,
        formattedTotal,
        currency: "INR" as const,
        expiresAt: expiresAt.toISOString(),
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
