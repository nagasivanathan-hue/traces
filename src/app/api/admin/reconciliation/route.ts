import { NextResponse } from "next/server";
import { desc } from "drizzle-orm";
import { isDatabaseConfigured } from "@/db";
import { withRlsContext } from "@/db/rls";
import * as schema from "@/db/schema";
import { requireAdminApiUser } from "@/lib/admin-guard";
import { recordAuditLog } from "@/lib/audit";
import { getPaymentGateway } from "@/lib/payments/razorpay";
import { canManageEventsAndSchedule } from "@/lib/rbac";

export async function GET(request: Request) {
  const gate = await requireAdminApiUser({ permissionCheck: canManageEventsAndSchedule });
  if ("response" in gate) return gate.response;
  const user = gate.user;

  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "Database not configured." }, { status: 503 });
  }

  const url = new URL(request.url);
  const checkGateway = url.searchParams.get("live") === "1";

  const { orders, payments } = await withRlsContext(
    { role: "super_admin", userId: user.id },
    async (tx) => {
      const [ordRows, payRows] = await Promise.all([
        tx.select().from(schema.orders).orderBy(desc(schema.orders.createdAt)).limit(500),
        tx.select().from(schema.payments).orderBy(desc(schema.payments.createdAt)).limit(500),
      ]);
      return { orders: ordRows, payments: payRows };
    }
  );

  const now = Date.now();
  const paymentsByOrderId = new Map<string, typeof payments>();
  for (const p of payments) {
    if (!p.orderId) continue;
    const list = paymentsByOrderId.get(p.orderId) ?? [];
    list.push(p);
    paymentsByOrderId.set(p.orderId, list);
  }

  const paidOrderWithoutPayment: Array<{ orderId: string; gatewayOrderId: string | null; amountPaise: number }> = [];
  const amountMismatches: Array<{ orderId: string; orderPaise: number; paymentPaise: number; paymentId: number }> = [];
  const expiredUnpaidHolds: Array<{ orderId: string; gatewayOrderId: string | null; expiresAt: string }> = [];
  const gatewayMismatches: Array<{ gatewayOrderId: string; dbStatus: string; gatewayPaymentId: string; gatewayStatus: string; gatewayPaise: number }> = [];

  for (const ord of orders) {
    const linked = paymentsByOrderId.get(ord.id) ?? [];
    if (ord.status === "paid" && linked.length === 0) {
      paidOrderWithoutPayment.push({
        orderId: ord.id,
        gatewayOrderId: ord.gatewayOrderId,
        amountPaise: ord.amountPaise,
      });
    }
    for (const p of linked) {
      if (p.amountPaise !== ord.amountPaise) {
        amountMismatches.push({
          orderId: ord.id,
          orderPaise: ord.amountPaise,
          paymentPaise: p.amountPaise,
          paymentId: p.id,
        });
      }
    }
    if (ord.status === "created" && new Date(ord.expiresAt).getTime() <= now) {
      expiredUnpaidHolds.push({
        orderId: ord.id,
        gatewayOrderId: ord.gatewayOrderId,
        expiresAt: new Date(ord.expiresAt).toISOString(),
      });
    }
  }

  const gateway = getPaymentGateway();
  let gatewayChecked = false;
  if (checkGateway && gateway.isConfigured()) {
    gatewayChecked = true;
    for (const ord of orders.slice(0, 25)) {
      if (!ord.gatewayOrderId) continue;
      try {
        const gwPayments = await gateway.fetchOrderPayments(ord.gatewayOrderId);
        for (const gp of gwPayments) {
          if (gp.status === "captured" && ord.status !== "paid") {
            gatewayMismatches.push({
              gatewayOrderId: ord.gatewayOrderId,
              dbStatus: ord.status,
              gatewayPaymentId: gp.id,
              gatewayStatus: gp.status,
              gatewayPaise: gp.amountPaise,
            });
          }
        }
      } catch {
        // continue checking other orders even if one gateway fetch fails
      }
    }
  }

  await recordAuditLog({
    actorUserId: user.id,
    actorEmail: user.email,
    action: "payment_reconciliation_run",
    entity: "payments",
    after: {
      totalOrders: orders.length,
      totalPayments: payments.length,
      gatewayChecked,
      mismatchCount:
        paidOrderWithoutPayment.length + amountMismatches.length + gatewayMismatches.length,
    },
  });

  return NextResponse.json({
    summary: {
      totalOrders: orders.length,
      totalPayments: payments.length,
      gatewayConfigured: gateway.isConfigured(),
      gatewayMode: gateway.getMode(),
      gatewayChecked,
    },
    mismatches: {
      paidOrderWithoutPayment,
      amountMismatches,
      expiredUnpaidHolds,
      gatewayMismatches,
    },
  });
}
