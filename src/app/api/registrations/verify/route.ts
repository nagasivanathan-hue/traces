import { NextResponse } from "next/server";
import { isDatabaseConfigured } from "@/db";
import { extractClientIpHash, hashIpAddress } from "@/lib/audit";
import { getPaymentGateway } from "@/lib/payments/razorpay";
import { checkRateLimit } from "@/lib/rate-limit";
import { checkPersistentRateLimit } from "@/lib/rate-limit-db";
import { fulfillPaidOrder, RegistrationConflictError } from "@/lib/registrations/fulfill";
import { verifyPaymentPayloadSchema } from "@/lib/registrations/schemas";

export async function POST(request: Request) {
  const rawIp = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const ipHash = hashIpAddress(rawIp) || "local";

  if (isDatabaseConfigured()) {
    const rl = await checkPersistentRateLimit({
      bucketKey: `verify_ip:${ipHash}`,
      limit: 15,
      windowSeconds: 60,
    });
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Too many payment verification attempts. Please wait a minute and retry." },
        { status: 429, headers: { "Cache-Control": "no-store" } }
      );
    }
  } else {
    const memRl = checkRateLimit(`verify:${rawIp}`, 15, 60_000);
    if (!memRl.allowed) {
      return NextResponse.json(
        { error: "Too many payment verification attempts. Please wait a minute and retry." },
        { status: 429, headers: { "Cache-Control": "no-store" } }
      );
    }
  }

  const body = await request.json().catch(() => null);
  const parsed = verifyPaymentPayloadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid payment verification payload." },
      { status: 400, headers: { "Cache-Control": "no-store" } }
    );
  }

  const gateway = getPaymentGateway();
  if (!gateway.isConfigured()) {
    return NextResponse.json(
      { error: "Payment gateway credentials are not configured." },
      { status: 503, headers: { "Cache-Control": "no-store" } }
    );
  }

  const signatureValid = gateway.verifyCheckoutSignature({
    orderId: parsed.data.razorpay_order_id,
    paymentId: parsed.data.razorpay_payment_id,
    signature: parsed.data.razorpay_signature,
  });

  if (!signatureValid) {
    return NextResponse.json(
      { error: "Invalid gateway payment signature.", code: "INVALID_SIGNATURE" },
      { status: 400, headers: { "Cache-Control": "no-store" } }
    );
  }

  try {
    const clientIpHash = await extractClientIpHash();
    const result = await fulfillPaidOrder({
      gatewayOrderId: parsed.data.razorpay_order_id,
      gatewayPaymentId: parsed.data.razorpay_payment_id,
      ipHash: clientIpHash,
    });

    return NextResponse.json(
      { verified: true, ...result },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    if (err instanceof RegistrationConflictError) {
      return NextResponse.json(
        { error: err.message, code: err.code },
        { status: err.statusCode, headers: { "Cache-Control": "no-store" } }
      );
    }
    return NextResponse.json(
      { error: "Payment verified but order fulfillment failed. Contact support with your Payment ID." },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
