import { NextResponse } from "next/server";
import { z } from "zod";
import { siteConfig } from "@/config/site";
import { isDatabaseConfigured } from "@/db";
import { hashIpAddress } from "@/lib/audit";
import { verifyTurnstileToken } from "@/lib/lookup";
import { checkRateLimit } from "@/lib/rate-limit";
import { checkPersistentRateLimit } from "@/lib/rate-limit-db";

const contactSchema = z.object({
  name: z.string().trim().min(2, "Enter your full name").max(120),
  email: z.string().trim().email("Enter a valid reply email").max(180),
  subject: z.string().trim().min(3, "Enter a brief subject").max(160),
  message: z.string().trim().min(10, "Message must be at least 10 characters").max(2000),
  turnstileToken: z.string().trim().optional(),
});

export async function POST(request: Request) {
  const rawIp = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const ipHash = hashIpAddress(rawIp) || "local";

  if (isDatabaseConfigured()) {
    const rl = await checkPersistentRateLimit({
      bucketKey: `contact_ip:${ipHash}`,
      limit: 5,
      windowSeconds: 60,
    });
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Too many enquiries submitted. Please wait a minute and retry." },
        { status: 429 }
      );
    }
  } else {
    const memRl = checkRateLimit(`contact:${rawIp}`, 5, 60_000);
    if (!memRl.allowed) {
      return NextResponse.json(
        { error: "Too many enquiries submitted. Please wait a minute and retry." },
        { status: 429 }
      );
    }
  }

  const body = await request.json().catch(() => null);
  const parsed = contactSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Complete all enquiry fields cleanly.", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const turnstile = await verifyTurnstileToken(parsed.data.turnstileToken, rawIp);
  if (!turnstile.ok) {
    return NextResponse.json(
      { error: turnstile.error || "Security verification failed." },
      { status: 400 }
    );
  }

  const mailtoUrl = `mailto:${siteConfig.contact.email}?subject=${encodeURIComponent(
    `[TRACES '27 Enquiry] ${parsed.data.subject}`
  )}&body=${encodeURIComponent(
    `From: ${parsed.data.name} (${parsed.data.email})\n\n${parsed.data.message}`
  )}`;

  const resendApiKey = process.env.RESEND_API_KEY;
  const fromEmail = process.env.EMAIL_FROM;
  if (resendApiKey && fromEmail) {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${resendApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [siteConfig.contact.email],
        reply_to: parsed.data.email,
        subject: `[TRACES '27 Enquiry] ${parsed.data.subject}`,
        text: `From: ${parsed.data.name} <${parsed.data.email}>\n\n${parsed.data.message}`,
      }),
    });
    if (res.ok) {
      return NextResponse.json({ delivered: true, mailtoUrl }, { status: 200 });
    }
  }

  // Honest mailto fallback when outbound mail credentials are not active
  return NextResponse.json(
    {
      delivered: false,
      fallbackRequired: true,
      mailtoUrl,
      message:
        "Direct webmail relay is pending credentials — click below to send your prepared message via your email app.",
    },
    { status: 200 }
  );
}
