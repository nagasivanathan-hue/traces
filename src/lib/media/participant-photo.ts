import "server-only";
import crypto from "node:crypto";
import { put } from "@vercel/blob";
import { validateAndStripImageMetadata, type AllowedPhotoMime } from "./exif-strip";

const VBLOB_PREFIX = "vblob-enc:";

function resolveMediaKey(): Buffer {
  const rawSecret =
    process.env.PASS_SIGNING_SECRET ||
    process.env.LOOKUP_COOKIE_SECRET ||
    process.env.BETTER_AUTH_SECRET ||
    (process.env.VERCEL_ENV === "production"
      ? ""
      : "traces-2027-local-preview-media-key-do-not-use-in-prod");
  if (!rawSecret || rawSecret.length < 16) {
    throw new Error("PASS_SIGNING_SECRET or BETTER_AUTH_SECRET must be set for private media.");
  }
  return crypto.createHash("sha256").update(`traces27-photo:${rawSecret}`).digest();
}

export function encryptPhotoBytes(plain: Uint8Array): Buffer {
  const key = resolveMediaKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([cipher.update(plain), cipher.final()]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([iv, tag, encrypted]);
}

export function decryptPhotoBytes(ciphertext: Uint8Array): Buffer {
  if (ciphertext.length < 28) {
    throw new Error("Corrupted encrypted photo payload.");
  }
  const key = resolveMediaKey();
  const iv = ciphertext.subarray(0, 12);
  const tag = ciphertext.subarray(12, 28);
  const body = ciphertext.subarray(28);
  const decipher = crypto.createDecipheriv("aes-256-gcm", key, iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(body), decipher.final()]);
}

export async function storePrivateParticipantPhoto(
  rawBytes: Uint8Array
): Promise<{ photoPath: string; mimeType: AllowedPhotoMime }> {
  const { detected, cleanBytes } = validateAndStripImageMetadata(rawBytes);
  const encrypted = encryptPhotoBytes(cleanBytes);

  if (process.env.BLOB_READ_WRITE_TOKEN) {
    const objectKey = `participant-photos/${crypto.randomUUID()}.enc`;
    const uploaded = await put(objectKey, encrypted, {
      access: "public",
      contentType: "application/octet-stream",
      addRandomSuffix: true,
    });
    return {
      photoPath: `${VBLOB_PREFIX}${detected.mimeType}:${uploaded.url}`,
      mimeType: detected.mimeType,
    };
  }

  // Fallback for local/test environments without BLOB_READ_WRITE_TOKEN configured
  const b64 = encrypted.toString("base64");
  return {
    photoPath: `inline-enc:${detected.mimeType}:${b64}`,
    mimeType: detected.mimeType,
  };
}

export async function loadPrivateParticipantPhoto(
  photoPath: string | null | undefined
): Promise<{ bytes: Buffer; mimeType: AllowedPhotoMime } | null> {
  if (!photoPath) return null;

  if (photoPath.startsWith("inline-enc:")) {
    const rest = photoPath.slice("inline-enc:".length);
    const sep = rest.indexOf(":");
    if (sep <= 0) return null;
    const mimeType = rest.slice(0, sep) as AllowedPhotoMime;
    const b64 = rest.slice(sep + 1);
    const enc = Buffer.from(b64, "base64");
    return { bytes: decryptPhotoBytes(enc), mimeType };
  }

  if (photoPath.startsWith(VBLOB_PREFIX)) {
    const rest = photoPath.slice(VBLOB_PREFIX.length);
    const sep = rest.indexOf(":");
    if (sep <= 0) return null;
    const mimeType = rest.slice(0, sep) as AllowedPhotoMime;
    const blobUrl = rest.slice(sep + 1);
    const res = await fetch(blobUrl, { cache: "no-store" });
    if (!res.ok) return null;
    const enc = new Uint8Array(await res.arrayBuffer());
    return { bytes: decryptPhotoBytes(enc), mimeType };
  }

  return null;
}

export function signPhotoGrantToken(photoPath: string, nowMs = Date.now()): string {
  const exp = Math.floor(nowMs / 1000) + 3600; // 1 hour window for checkout flow
  const payload = Buffer.from(JSON.stringify({ photoPath, exp }), "utf8").toString("base64url");
  const sig = crypto
    .createHmac("sha256", resolveMediaKey())
    .update(payload)
    .digest("base64url");
  return `${payload}.${sig}`;
}

export function verifyPhotoGrantToken(
  token: string | null | undefined,
  expectedPhotoPath: string | null | undefined,
  nowMs = Date.now()
): boolean {
  if (!token || !expectedPhotoPath) return false;
  const parts = token.split(".");
  if (parts.length !== 2) return false;
  const [payload, sig] = parts;
  if (!payload || !sig) return false;

  const expected = crypto
    .createHmac("sha256", resolveMediaKey())
    .update(payload)
    .digest("base64url");
  const sigBuf = Buffer.from(sig, "utf8");
  const expBuf = Buffer.from(expected, "utf8");
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return false;
  }

  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as {
      photoPath?: string;
      exp?: number;
    };
    return (
      parsed.photoPath === expectedPhotoPath &&
      typeof parsed.exp === "number" &&
      parsed.exp > Math.floor(nowMs / 1000)
    );
  } catch {
    return false;
  }
}
