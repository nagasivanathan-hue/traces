import { NextResponse } from "next/server";
import { extractClientIpHash } from "@/lib/audit";
import { getPaymentGateway } from "@/lib/payments/razorpay";
import { fulfillPaidOrder, RegistrationConflictError } from "@/lib/registrations/fulfill";
import { verifyPaymentPayloadSchema } from "@/lib/registrations/schemas";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = verifyPaymentPayloadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid payment verification payload." }, { status: 400 });
  }

  const gateway = getPaymentGateway();
  if (!gateway.isConfigured()) {
    return NextResponse.json(
      { error: "Payment gateway credentials are not configured." },
      { status: 503 }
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
      { status: 400 }
    );
  }

  try {
    const ipHash = await extractClientIpHash();
    const result = await fulfillPaidOrder({
      gatewayOrderId: parsed.data.razorpay_order_id,
      gatewayPaymentId: parsed.data.razorpay_payment_id,
      ipHash,
    });

    return NextResponse.json({ verified: true, ...result }, { status: 200 });
  } catch (err) {
    if (err instanceof RegistrationConflictError) {
      return NextResponse.json(
        { error: err.message, code: err.code },
        { status: err.statusCode }
      );
    }
    return NextResponse.json(
      { error: "Payment verified but order fulfillment failed. Contact support with your Payment ID." },
      { status: 500 }
    );
  }
}
