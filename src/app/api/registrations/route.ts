import { NextResponse } from "next/server";

/**
 * Legacy pre-P2 direct registration endpoint intentionally disabled (P7 security hardening):
 * registrations are accepted strictly after server-side Razorpay signature / webhook verification
 * via POST /api/registrations/order -> POST /api/registrations/verify.
 */
export async function POST() {
  return NextResponse.json(
    {
      error:
        "Direct unverified registration has been retired. Use /api/registrations/order and verified checkout.",
      code: "ENDPOINT_RETIRED",
    },
    {
      status: 410,
      headers: { "Cache-Control": "no-store" },
    }
  );
}
