export type AllowedPhotoMime = "image/jpeg" | "image/png" | "image/webp";

export const MAX_PARTICIPANT_PHOTO_BYTES = 2 * 1024 * 1024; // 2 MB

export interface DetectedImage {
  mimeType: AllowedPhotoMime;
  ext: "jpg" | "png" | "webp";
}

/**
 * Inspects file magic bytes (never trusts client Content-Type).
 */
export function detectImageMagicBytes(bytes: Uint8Array): DetectedImage | null {
  if (bytes.length < 12 || bytes.length > MAX_PARTICIPANT_PHOTO_BYTES) return null;

  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return { mimeType: "image/jpeg", ext: "jpg" };
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return { mimeType: "image/png", ext: "png" };
  }

  // WebP: RIFF....WEBP
  if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return { mimeType: "image/webp", ext: "webp" };
  }

  return null;
}

function stripJpegMetadata(bytes: Uint8Array): Uint8Array {
  if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) {
    throw new Error("Invalid JPEG header.");
  }

  const parts: Uint8Array[] = [bytes.slice(0, 2)]; // SOI
  let pos = 2;

  while (pos < bytes.length) {
    if (bytes[pos] !== 0xff) {
      throw new Error("Malformed JPEG marker boundary.");
    }
    while (pos < bytes.length && bytes[pos] === 0xff) {
      pos += 1;
    }
    if (pos >= bytes.length) break;

    const marker = bytes[pos]!;
    pos += 1;

    if (marker === 0xd9) {
      // EOI
      parts.push(new Uint8Array([0xff, 0xd9]));
      break;
    }

    if (marker === 0x00 || (marker >= 0xd0 && marker <= 0xd7) || marker === 0x01) {
      parts.push(new Uint8Array([0xff, marker]));
      continue;
    }

    if (pos + 2 > bytes.length) {
      throw new Error("Truncated JPEG segment.");
    }
    const segLen = (bytes[pos]! << 8) | bytes[pos + 1]!;
    if (segLen < 2 || pos + segLen > bytes.length) {
      throw new Error("Invalid JPEG segment length.");
    }

    const segEnd = pos + segLen;

    if (marker === 0xda) {
      // SOS header + entropy stream until EOI
      parts.push(new Uint8Array([0xff, marker]));
      parts.push(bytes.slice(pos, bytes.length));
      break;
    }

    // Strip EXIF/XMP/IPTC/ICC/comments (APP1..APP15 except APP0, plus COM 0xFE)
    const isMetadataSegment = (marker >= 0xe1 && marker <= 0xef) || marker === 0xfe;
    if (!isMetadataSegment) {
      parts.push(new Uint8Array([0xff, marker]));
      parts.push(bytes.slice(pos, segEnd));
    }

    pos = segEnd;
  }

  const totalLen = parts.reduce((acc, p) => acc + p.length, 0);
  const out = new Uint8Array(totalLen);
  let offset = 0;
  for (const p of parts) {
    out.set(p, offset);
    offset += p.length;
  }
  return out;
}

const PNG_KEEP_CHUNKS = new Set(["IHDR", "PLTE", "tRNS", "IDAT", "IEND"]);

function stripPngMetadata(bytes: Uint8Array): Uint8Array {
  const parts: Uint8Array[] = [bytes.slice(0, 8)]; // 8-byte PNG signature
  let pos = 8;
  let seenIhdr = false;
  let seenIend = false;

  while (pos + 12 <= bytes.length) {
    const length =
      ((bytes[pos]! << 24) | (bytes[pos + 1]! << 16) | (bytes[pos + 2]! << 8) | bytes[pos + 3]!) >>>
      0;
    const chunkType = String.fromCharCode(
      bytes[pos + 4]!,
      bytes[pos + 5]!,
      bytes[pos + 6]!,
      bytes[pos + 7]!
    );
    const totalChunkLen = 12 + length;
    if (pos + totalChunkLen > bytes.length) {
      throw new Error("Truncated PNG chunk.");
    }

    if (chunkType === "IHDR") seenIhdr = true;
    if (chunkType === "IEND") seenIend = true;

    if (PNG_KEEP_CHUNKS.has(chunkType)) {
      parts.push(bytes.slice(pos, pos + totalChunkLen));
    }

    pos += totalChunkLen;
    if (chunkType === "IEND") break;
  }

  if (!seenIhdr || !seenIend) {
    throw new Error("PNG image missing required IHDR/IEND chunks.");
  }

  const totalLen = parts.reduce((acc, p) => acc + p.length, 0);
  const out = new Uint8Array(totalLen);
  let offset = 0;
  for (const p of parts) {
    out.set(p, offset);
    offset += p.length;
  }
  return out;
}

const WEBP_STRIP_CHUNKS = new Set(["EXIF", "XMP ", "ICCP"]);

function stripWebpMetadata(bytes: Uint8Array): Uint8Array {
  const parts: Uint8Array[] = [];
  let pos = 12;

  while (pos + 8 <= bytes.length) {
    const fourcc = String.fromCharCode(
      bytes[pos]!,
      bytes[pos + 1]!,
      bytes[pos + 2]!,
      bytes[pos + 3]!
    );
    const chunkSize =
      (bytes[pos + 4]! | (bytes[pos + 5]! << 8) | (bytes[pos + 6]! << 16) | (bytes[pos + 7]! << 24)) >>>
      0;
    const paddedSize = chunkSize + (chunkSize % 2);
    const chunkEnd = pos + 8 + paddedSize;
    if (chunkEnd > bytes.length) {
      throw new Error("Truncated WebP RIFF chunk.");
    }

    if (!WEBP_STRIP_CHUNKS.has(fourcc)) {
      const slice = bytes.slice(pos, chunkEnd);
      if (fourcc === "VP8X" && slice.length >= 12) {
        // Clear EXIF (0x08), XMP (0x04), ICC (0x20) feature flags
        slice[8] = slice[8]! & ~(0x08 | 0x04 | 0x20);
      }
      parts.push(slice);
    }

    pos = chunkEnd;
  }

  const bodyLen = parts.reduce((acc, p) => acc + p.length, 0);
  const riffSize = 4 + bodyLen; // "WEBP" + chunks
  const out = new Uint8Array(12 + bodyLen);
  out.set(bytes.slice(0, 4), 0); // "RIFF"
  out[4] = riffSize & 0xff;
  out[5] = (riffSize >>> 8) & 0xff;
  out[6] = (riffSize >>> 16) & 0xff;
  out[7] = (riffSize >>> 24) & 0xff;
  out.set(bytes.slice(8, 12), 8); // "WEBP"

  let offset = 12;
  for (const p of parts) {
    out.set(p, offset);
    offset += p.length;
  }
  return out;
}

export function validateAndStripImageMetadata(bytes: Uint8Array): {
  detected: DetectedImage;
  cleanBytes: Uint8Array;
} {
  if (bytes.length === 0 || bytes.length > MAX_PARTICIPANT_PHOTO_BYTES) {
    throw new Error("Photo must be non-empty and at most 2 MB.");
  }
  const detected = detectImageMagicBytes(bytes);
  if (!detected) {
    throw new Error("Unsupported or corrupted image file. Use JPEG, PNG, or WebP.");
  }

  let cleanBytes: Uint8Array;
  if (detected.mimeType === "image/jpeg") {
    cleanBytes = stripJpegMetadata(bytes);
  } else if (detected.mimeType === "image/png") {
    cleanBytes = stripPngMetadata(bytes);
  } else {
    cleanBytes = stripWebpMetadata(bytes);
  }

  return { detected, cleanBytes };
}
