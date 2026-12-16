import crypto from "node:crypto";
import { getEnv } from "@/lib/env";
import {
  isValidParticipantCode,
  isValidPublicId,
  isValidRegistrationId,
  isValidTracesId,
  normalizeParticipantCode,
} from "@/lib/participant-id";

export const LOOKUP_COOKIE_NAME = "traces27_lookup_session";
export const LOOKUP_MAX_FAILURES = 5;
export const LOOKUP_LOCKOUT_MINUTES = 15;
export const LOOKUP_SESSION_TTL_SECONDS = 15 * 60;
export const GENERIC_LOOKUP_ERROR = "Details don't match";

function resolveLookupCookieSecret(): string {
  const env = getEnv();
  const configured = env.LOOKUP_COOKIE_SECRET || env.BETTER_AUTH_SECRET || process.env.PASS_SIGNING_SECRET;
  if (configured && configured.length >= 16) return configured;
  if (process.env.VERCEL_ENV === "production") {
    throw new Error("LOOKUP_COOKIE_SECRET or BETTER_AUTH_SECRET must be set in production.");
  }
  return "traces-2027-preview-or-local-lookup-secret";
}

export function isValidLookupParticipantId(raw: string): boolean {
  const norm = normalizeParticipantCode(raw);
  const digits = getEnv().ID_DIGITS;
  return (
    isValidRegistrationId(norm) ||
    isValidTracesId(norm) ||
    isValidPublicId(norm, digits) ||
    isValidParticipantCode(norm)
  );
}

/**
 * Constant-time DOB comparison using fixed-length HMAC digests to prevent timing leaks
 * regardless of whether the Participant ID existed.
 */
export function constantTimeMatchDob(inputDob: string, storedDob: string | null | undefined): boolean {
  const secret = resolveLookupCookieSecret();
  const normalizedInput = inputDob.trim();
  const normalizedStored = (storedDob ?? "1900-01-01").trim();

  const a = crypto.createHmac("sha256", secret).update(normalizedInput).digest();
  const b = crypto.createHmac("sha256", secret).update(normalizedStored).digest();

  const hashesMatch = crypto.timingSafeEqual(a, b);
  return Boolean(storedDob) && hashesMatch;
}

export function maskMobileNumber(rawMobile: string | null | undefined): string {
  if (!rawMobile) return "Not provided";
  const digits = rawMobile.replace(/\D/g, "");
  if (digits.length < 4) return "••••";
  const tail = digits.slice(-4);
  return `+91 ••••••${tail}`;
}

export interface LookupCookiePayload {
  pid: number;
  publicId: string;
  iat: number;
  exp: number;
}

export function signLookupSessionToken(
  participantId: number,
  publicId: string,
  nowMs = Date.now()
): string {
  const payload: LookupCookiePayload = {
    pid: participantId,
    publicId,
    iat: Math.floor(nowMs / 1000),
    exp: Math.floor(nowMs / 1000) + LOOKUP_SESSION_TTL_SECONDS,
  };
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = crypto
    .createHmac("sha256", resolveLookupCookieSecret())
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifyLookupSessionToken(
  token: string | null | undefined,
  nowMs = Date.now()
): LookupCookiePayload | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;

  const expected = crypto
    .createHmac("sha256", resolveLookupCookieSecret())
    .update(encoded)
    .digest("base64url");
  const sigBuf = Buffer.from(sig, "utf8");
  const expBuf = Buffer.from(expected, "utf8");
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const payload = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    ) as LookupCookiePayload;
    if (
      typeof payload.pid !== "number" ||
      typeof payload.publicId !== "string" ||
      typeof payload.exp !== "number"
    ) {
      return null;
    }
    if (payload.exp <= Math.floor(nowMs / 1000)) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

export type CompletionLabel =
  | "Upcoming"
  | "Completed"
  | "Absent"
  | "Disqualified"
  | "Awaiting update";

/**
 * Computes participant-facing event completion status strictly per P3 rules:
 * - "Upcoming" is derived from the schedule (`now < startsAt`).
 * - "Completed" requires BOTH event ended (`now > endsAt`) AND admin status === "completed".
 * - Otherwise shows "Absent", "Disqualified", or "Awaiting update".
 */
export function deriveEventCompletionStatus(input: {
  startsAtIso?: string | null;
  endsAtIso?: string | null;
  participationStatus: string;
  now?: Date;
}): CompletionLabel {
  const nowMs = (input.now ?? new Date()).getTime();
  const startMs = input.startsAtIso ? Date.parse(input.startsAtIso) : Number.NaN;
  const endMs = input.endsAtIso ? Date.parse(input.endsAtIso) : Number.NaN;
  const status = input.participationStatus.toLowerCase();

  if (status === "absent") return "Absent";
  if (status === "disqualified") return "Disqualified";

  if (Number.isFinite(startMs) && nowMs < startMs) {
    return "Upcoming";
  }

  if (status === "completed" && Number.isFinite(endMs) && nowMs > endMs) {
    return "Completed";
  }

  return "Awaiting update";
}

export async function verifyTurnstileToken(
  token: string | undefined,
  remoteIp?: string | null
): Promise<{ ok: boolean; configured: boolean; error?: string }> {
  const secretKey = getEnv().TURNSTILE_SECRET_KEY;
  if (!secretKey) {
    return { ok: true, configured: false };
  }
  if (!token || !token.trim()) {
    return { ok: false, configured: true, error: "Complete the Turnstile security check." };
  }

  try {
    const form = new URLSearchParams();
    form.set("secret", secretKey);
    form.set("response", token.trim());
    if (remoteIp) form.set("remoteip", remoteIp);

    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: form.toString(),
    });
    const json = (await res.json().catch(() => ({}))) as { success?: boolean };
    if (!json.success) {
      return { ok: false, configured: true, error: "Turnstile verification failed. Please retry." };
    }
    return { ok: true, configured: true };
  } catch {
    return { ok: false, configured: true, error: "Unable to verify Turnstile challenge." };
  }
}
