import { z } from "zod";
import { DEFAULT_MAX_EVENTS_PER_PARTICIPANT } from "@/config/pricing";

export const CONSENT_VERSION = "2027-v1";
export const ORDER_HOLD_MINUTES = 15;

export function normalizeIndianMobile(raw: string): string | null {
  const digits = raw.replace(/[\s()-]/g, "").replace(/^\+/, "");
  if (/^[6-9]\d{9}$/.test(digits)) {
    return `+91${digits}`;
  }
  if (/^91[6-9]\d{9}$/.test(digits)) {
    return `+${digits}`;
  }
  return null;
}

export function normalizeDob(raw: string): string | null {
  const trimmed = raw.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return null;
  const parsed = Date.parse(`${trimmed}T00:00:00Z`);
  if (!Number.isFinite(parsed)) return null;
  const year = Number(trimmed.slice(0, 4));
  if (year < 1990 || year > 2013) return null;
  return trimmed;
}

export const p2TeamMemberSchema = z.object({
  fullName: z.string().trim().min(2, "Member name required").max(120),
  mobile: z
    .string()
    .trim()
    .refine((v) => Boolean(normalizeIndianMobile(v)), "Enter a valid +91 mobile number"),
  collegeName: z.string().trim().max(180).optional(),
});

export const createOrderPayloadSchema = z
  .object({
    fullName: z.string().trim().min(2, "Full name is required").max(120),
    dob: z
      .string()
      .trim()
      .refine((v) => Boolean(normalizeDob(v)), "Enter a valid date of birth (YYYY-MM-DD)"),
    mobile: z
      .string()
      .trim()
      .refine((v) => Boolean(normalizeIndianMobile(v)), "Enter a valid 10-digit +91 mobile number"),
    email: z
      .string()
      .trim()
      .email("Enter a valid email address")
      .max(180)
      .optional()
      .or(z.literal("")),
    collegeId: z.number().int().positive().nullable().optional(),
    collegeOther: z.string().trim().max(180).optional(),
    department: z.string().trim().min(2, "Department is required").max(120),
    yearOfStudy: z.string().trim().min(1, "Year of study is required").max(40),
    eventSlugs: z
      .array(z.string().trim().min(1))
      .min(1, "Select at least 1 event")
      .max(DEFAULT_MAX_EVENTS_PER_PARTICIPANT, `Maximum ${DEFAULT_MAX_EVENTS_PER_PARTICIPANT} events per participant`),
    teamName: z.string().trim().max(120).optional(),
    teamMembers: z.array(p2TeamMemberSchema).max(14).optional().default([]),
    consentAccepted: z.literal(true, {
      error: "Consent to Terms, Privacy, and Refund Policy is required",
    }),
    consentVersion: z.literal(CONSENT_VERSION),
    turnstileToken: z.string().trim().optional(),
  })
  .refine(
    (v) => Boolean(v.collegeId || (v.collegeOther && v.collegeOther.trim().length >= 2)),
    { message: "Select a college or enter your college name under Other.", path: ["collegeOther"] }
  );

export type CreateOrderPayload = z.infer<typeof createOrderPayloadSchema>;

export const verifyPaymentPayloadSchema = z.object({
  orderId: z.string().uuid().optional(),
  razorpay_order_id: z.string().trim().min(5),
  razorpay_payment_id: z.string().trim().min(5),
  razorpay_signature: z.string().trim().min(10),
});
