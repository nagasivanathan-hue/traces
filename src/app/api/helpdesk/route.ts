import { NextResponse } from "next/server";
import { z } from "zod";
import { siteConfig } from "@/config/site";
import { hashIpAddress } from "@/lib/audit";
import { answerHelpDeskQuestion } from "@/lib/helpdesk/knowledge";
import { checkPersistentRateLimit } from "@/lib/rate-limit-db";

const helpDeskSchema = z.object({
  message: z.string().trim().min(1, "Please enter a question.").max(400, "Question is too long (max 400 characters)."),
});

export async function POST(request: Request) {
  const forwarded = request.headers.get("x-forwarded-for");
  const clientIp = forwarded?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "unknown";
  const ipHash = hashIpAddress(clientIp) ?? "unknown";

  const rate = await checkPersistentRateLimit({
    bucketKey: `helpdesk:${ipHash}`,
    limit: 25,
    windowSeconds: 300,
  });

  if (!rate.allowed) {
    return NextResponse.json(
      {
        error: "Too many Help Desk messages. Please wait a couple of minutes or call the organiser helpline.",
      },
      { status: 429 }
    );
  }

  const rawBody = await request.json().catch(() => null);
  const parsed = helpDeskSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid Help Desk question." },
      { status: 400 }
    );
  }

  // Note: Never log raw user query text or IP to keep logs free of personal data.
  const result = await answerHelpDeskQuestion(parsed.data.message);

  return NextResponse.json({
    ...result,
    contacts: {
      phoneDisplay: siteConfig.contact.enquiryPhone.display,
      phoneTel: siteConfig.contact.enquiryPhone.tel,
      email: siteConfig.contact.email,
      instagramHandle: siteConfig.contact.instagram.handle,
      instagramUrl: siteConfig.contact.instagram.url,
    },
  });
}
