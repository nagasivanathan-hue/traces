// Server-only private acknowledgement storage (uses node:crypto AES-256-GCM).
import crypto from "node:crypto";
import { put } from "@vercel/blob";
import { normalizeParticipantCode } from "@/lib/participant-id";

export type AcknowledgementCategory = "music" | "dance";

const VBLOB_PREFIX = "vblob-ack:";
const INLINE_PREFIX = "inline-ack:";
export const MAX_ACKNOWLEDGEMENT_BYTES = 8 * 1024 * 1024; // 8 MB

function resolveAckKey(): Buffer {
  const rawSecret =
    process.env.PASS_SIGNING_SECRET ||
    process.env.LOOKUP_COOKIE_SECRET ||
    process.env.BETTER_AUTH_SECRET ||
    (process.env.VERCEL_ENV === "production"
      ? ""
      : "traces-2027-local-preview-ack-key-do-not-use-in-prod");
  if (!rawSecret || rawSecret.length < 16) {
    throw new Error("PASS_SIGNING_SECRET or BETTER_AUTH_SECRET must be set for private acknowledgements.");
  }
  return crypto.createHash("sha256").update(`traces27-ack:${rawSecret}`).digest();
}

export function encryptAckBytes(plain: Uint8Array): Buffer {
  const key = resolveAckKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([cipher.update(plain), cipher.final()]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([iv, tag, encrypted]);
}

export function decryptAckBytes(ciphertext: Uint8Array): Buffer {
  if (ciphertext.length < 28) {
    throw new Error("Corrupted encrypted acknowledgement payload.");
  }
  const key = resolveAckKey();
  const iv = ciphertext.subarray(0, 12);
  const tag = ciphertext.subarray(12, 28);
  const body = ciphertext.subarray(28);
  const decipher = crypto.createDecipheriv("aes-256-gcm", key, iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(body), decipher.final()]);
}

export function parseAcknowledgementFilename(
  filename: string
): { publicId: string; category: AcknowledgementCategory } | null {
  const baseName = filename.split(/[\\/]/).pop()?.trim() ?? "";
  const match = baseName.match(/^([A-Za-z0-9_-]+)-(music|dance)\.pdf$/i);
  if (!match) return null;
  const rawId = match[1]!;
  const category = match[2]!.toLowerCase() as AcknowledgementCategory;
  const normalizedId = normalizeParticipantCode(rawId);
  if (!normalizedId) return null;
  return { publicId: normalizedId, category };
}

export function assertValidPdfBytes(bytes: Uint8Array): void {
  if (bytes.byteLength < 16) {
    throw new Error("PDF file is empty or truncated.");
  }
  if (bytes.byteLength > MAX_ACKNOWLEDGEMENT_BYTES) {
    throw new Error("PDF file exceeds the 8 MB upload limit.");
  }
  const header = Buffer.from(bytes.subarray(0, 5)).toString("ascii");
  if (header !== "%PDF-") {
    throw new Error("File is not a valid PDF document.");
  }
}

export async function storePrivateAcknowledgementPdf(params: {
  publicId: string;
  category: AcknowledgementCategory;
  rawBytes: Uint8Array;
}): Promise<{ storageKey: string; fileSizeBytes: number }> {
  assertValidPdfBytes(params.rawBytes);
  const encrypted = encryptAckBytes(params.rawBytes);

  if (process.env.BLOB_READ_WRITE_TOKEN) {
    const objectKey = `acknowledgements/${params.publicId}-${params.category}-${crypto.randomUUID()}.enc`;
    const uploaded = await put(objectKey, encrypted, {
      access: "public",
      contentType: "application/octet-stream",
      addRandomSuffix: true,
    });
    return {
      storageKey: `${VBLOB_PREFIX}${uploaded.url}`,
      fileSizeBytes: params.rawBytes.byteLength,
    };
  }

  return {
    storageKey: `${INLINE_PREFIX}${encrypted.toString("base64")}`,
    fileSizeBytes: params.rawBytes.byteLength,
  };
}

export async function loadPrivateAcknowledgementPdf(
  storageKey: string | null | undefined
): Promise<Buffer | null> {
  if (!storageKey) return null;

  if (storageKey.startsWith(INLINE_PREFIX)) {
    const b64 = storageKey.slice(INLINE_PREFIX.length);
    return decryptAckBytes(Buffer.from(b64, "base64"));
  }

  if (storageKey.startsWith(VBLOB_PREFIX)) {
    const blobUrl = storageKey.slice(VBLOB_PREFIX.length);
    const res = await fetch(blobUrl, { cache: "no-store" });
    if (!res.ok) return null;
    const enc = new Uint8Array(await res.arrayBuffer());
    return decryptAckBytes(enc);
  }

  return null;
}
