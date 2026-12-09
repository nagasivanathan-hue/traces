import crypto from "node:crypto";

export interface PassPayload {
  passCode: string;
  regCode: string;
  holderName: string;
  issuedAt: string;
}

function resolveSigningSecret(): string {
  const configured = process.env.PASS_SIGNING_SECRET || process.env.BETTER_AUTH_SECRET;
  if (configured && configured.length >= 16) {
    return configured;
  }
  if (process.env.NODE_ENV === "production") {
    throw new Error("PASS_SIGNING_SECRET must be configured in production.");
  }
  return "traces-2027-local-dev-pass-secret";
}

export function signPassPayload(payload: PassPayload): string {
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = crypto
    .createHmac("sha256", resolveSigningSecret())
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifySignedPass(
  token: string
): { valid: true; payload: PassPayload } | { valid: false; reason: string } {
  const parts = token.split(".");
  if (parts.length !== 2) {
    return { valid: false, reason: "Malformed pass token." };
  }
  const [encoded, sig] = parts;
  if (!encoded || !sig) {
    return { valid: false, reason: "Missing signature segments." };
  }
  const expected = crypto
    .createHmac("sha256", resolveSigningSecret())
    .update(encoded)
    .digest("base64url");

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return { valid: false, reason: "Invalid pass signature." };
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    ) as PassPayload;
    if (!parsed.passCode || !parsed.regCode || !parsed.holderName) {
      return { valid: false, reason: "Incomplete pass payload." };
    }
    return { valid: true, payload: parsed };
  } catch {
    return { valid: false, reason: "Corrupted pass payload." };
  }
}
