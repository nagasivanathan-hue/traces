import { siteConfig } from "@/config/site";

export interface ConfirmationEmailInput {
  to: string | null;
  fullName: string;
  publicId: string;
  eventTitles: string[];
  formattedAmount: string;
  gatewayPaymentId: string;
}

export async function sendOptionalConfirmationEmail(
  input: ConfirmationEmailInput
): Promise<{ sent: boolean; reason: string }> {
  if (!input.to) {
    return { sent: false, reason: "no_email_provided" };
  }

  const resendApiKey = process.env.RESEND_API_KEY;
  const fromEmail = process.env.EMAIL_FROM;
  if (!resendApiKey || !fromEmail) {
    return { sent: false, reason: "provider_not_configured" };
  }

  const senderHeader = fromEmail.includes("<")
    ? fromEmail
    : `${siteConfig.orgName} <${fromEmail}>`;

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${resendApiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: senderHeader,
      to: [input.to],
      subject: `${siteConfig.name} Registration Confirmed — ${input.publicId}`,
      text: [
        `Hello ${input.fullName},`,
        "",
        `Your registration for ${siteConfig.name} (${siteConfig.dates.display} at ${siteConfig.venueFull}) is confirmed.`,
        `Participant ID: ${input.publicId}`,
        `Amount Paid: ${input.formattedAmount}`,
        `Payment Reference: ${input.gatewayPaymentId}`,
        `Events: ${input.eventTitles.join(", ")}`,
        "",
        `Issued by ${siteConfig.college} · ${siteConfig.presentedBy} (${siteConfig.orgName}).`,
        `Verify anytime at ${siteConfig.urls.site.replace(/\/$/, "")}/lookup using your Participant ID and Date of Birth.`,
      ].join("\n"),
    }),
  });

  if (!res.ok) {
    return { sent: false, reason: `provider_http_${res.status}` };
  }

  return { sent: true, reason: "sent" };
}
