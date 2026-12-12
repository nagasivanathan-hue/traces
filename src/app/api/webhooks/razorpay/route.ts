import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { isDatabaseConfigured } from "@/db";
import { withRlsContext } from "@/db/rls";
import * as schema from "@/db/schema";
import { getPaymentGateway } from "@/lib/payments/razorpay";
import { fulfillPaidOrder, RegistrationConflictError } from "@/lib/registrations/fulfill";

interface RazorpayWebhookPayload {
  event?: string;
  payload?: {
    payment?: {
      entity?: {
        id?: string;
        order_id?: string;
        amount?: number;
        status?: string;
      };
    };
    order?: {
      entity?: {
        id?: string;
        amount?: number;
        status?: string;
      };
    };
    refund?: {
      entity?: {
        id?: string;
        payment_id?: string;
        amount?: number;
      };
    };
  };
}

export async function POST(request: Request) {
  const rawBody = await request.text();
  const signature = request.headers.get("x-razorpay-signature");
  const eventId = request.headers.get("x-razorpay-event-id");

  const gateway = getPaymentGateway();
  if (!gateway.verifyWebhookSignature(rawBody, signature)) {
    return NextResponse.json({ error: "Invalid webhook signature." }, { status: 401 });
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "Database not configured." }, { status: 503 });
  }

  let parsed: RazorpayWebhookPayload;
  try {
    parsed = JSON.parse(rawBody) as RazorpayWebhookPayload;
  } catch {
    return NextResponse.json({ error: "Invalid JSON webhook payload." }, { status: 400 });
  }

  const eventName = parsed.event ?? "";

  if (eventId) {
    const alreadySeen = await withRlsContext({ role: "system_worker" }, async (tx) => {
      const existing = await tx
        .select({ id: schema.payments.id })
        .from(schema.payments)
        .where(eq(schema.payments.gatewayEventId, eventId))
        .limit(1);
      return existing.length > 0;
    });
    if (alreadySeen) {
      return NextResponse.json({ ok: true, idempotent: true });
    }
  }

  try {
    if (eventName === "payment.captured" || eventName === "order.paid") {
      const paymentEntity = parsed.payload?.payment?.entity;
      const orderEntity = parsed.payload?.order?.entity;
      const gatewayOrderId = paymentEntity?.order_id || orderEntity?.id;
      const gatewayPaymentId = paymentEntity?.id;
      const paidAmountPaise = paymentEntity?.amount ?? orderEntity?.amount ?? null;

      if (!gatewayOrderId || !gatewayPaymentId) {
        return NextResponse.json({ error: "Missing payment or order reference." }, { status: 400 });
      }

      const result = await fulfillPaidOrder({
        gatewayOrderId,
        gatewayPaymentId,
        gatewayEventId: eventId,
        paidAmountPaise,
      });

      return NextResponse.json({ ok: true, fulfilled: true, publicId: result.publicId });
    }

    if (eventName === "payment.failed") {
      const gatewayOrderId = parsed.payload?.payment?.entity?.order_id;
      if (gatewayOrderId) {
        await withRlsContext({ role: "system_worker" }, async (tx) => {
          await tx
            .update(schema.orders)
            .set({ status: "failed", updatedAt: new Date() })
            .where(
              and(
                eq(schema.orders.gatewayOrderId, gatewayOrderId),
                eq(schema.orders.status, "created")
              )
            );
          await tx.insert(schema.auditLog).values({
            action: "webhook_payment_failed",
            entity: "orders",
            entityId: gatewayOrderId,
            afterJson: { eventName, eventId },
          });
        });
      }
      return NextResponse.json({ ok: true, status: "failed_recorded" });
    }

    if (eventName === "refund.processed") {
      const refund = parsed.payload?.refund?.entity;
      if (refund?.payment_id) {
        await withRlsContext({ role: "system_worker" }, async (tx) => {
          const [updatedPayment] = await tx
            .update(schema.payments)
            .set({ status: "refunded", gatewayEventId: eventId ?? undefined })
            .where(eq(schema.payments.gatewayPaymentId, refund.payment_id!))
            .returning({ orderId: schema.payments.orderId });

          if (updatedPayment?.orderId) {
            await tx
              .update(schema.orders)
              .set({ status: "refunded", updatedAt: new Date() })
              .where(eq(schema.orders.id, updatedPayment.orderId));
          }

          await tx.insert(schema.auditLog).values({
            action: "webhook_refund_processed",
            entity: "payments",
            entityId: refund.payment_id!,
            afterJson: { refundId: refund.id, amount: refund.amount, eventId },
          });
        });
      }
      return NextResponse.json({ ok: true, status: "refund_recorded" });
    }

    return NextResponse.json({ ok: true, ignoredEvent: eventName });
  } catch (err) {
    if (err instanceof RegistrationConflictError) {
      return NextResponse.json(
        { error: err.message, code: err.code },
        { status: err.statusCode }
      );
    }
    return NextResponse.json({ error: "Webhook processing failed." }, { status: 500 });
  }
}
