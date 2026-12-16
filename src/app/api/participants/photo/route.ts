import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { eq, or } from "drizzle-orm";
import { isDatabaseConfigured } from "@/db";
import { withRlsContext } from "@/db/rls";
import * as schema from "@/db/schema";
import { hashIpAddress } from "@/lib/audit";
import { getSessionUser, isAuthConfigured } from "@/lib/auth/core";
import { evaluateAdminAccess } from "@/lib/admin-guard";
import { LOOKUP_COOKIE_NAME, verifyLookupSessionToken } from "@/lib/lookup";
import {
  loadPrivateParticipantPhoto,
  signPhotoGrantToken,
  storePrivateParticipantPhoto,
} from "@/lib/media/participant-photo";
import { MAX_PARTICIPANT_PHOTO_BYTES } from "@/lib/media/exif-strip";
import { normalizeParticipantCode } from "@/lib/participant-id";
import { consumePostgresRateLimit, NO_STORE_ADMIN_HEADERS } from "@/lib/security/admin-request";

export async function GET(request: Request) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "Database unavailable." }, { status: 503, headers: NO_STORE_ADMIN_HEADERS });
  }

  const url = new URL(request.url);
  const rawPid = url.searchParams.get("participantId")?.trim();

  const cookieStore = await cookies();
  const lookupSession = verifyLookupSessionToken(cookieStore.get(LOOKUP_COOKIE_NAME)?.value);

  const authReady = isAuthConfigured();
  const sessionUser = authReady ? await getSessionUser() : null;
  const adminEval = evaluateAdminAccess(sessionUser);

  if (!adminEval.ok && !lookupSession) {
    return NextResponse.json({ error: "Authorization required." }, { status: 401, headers: NO_STORE_ADMIN_HEADERS });
  }

  const participant = await withRlsContext(
    adminEval.ok
      ? { role: "super_admin", userId: adminEval.user.id }
      : { role: "participant", participantId: lookupSession!.pid },
    async (tx) => {
      if (adminEval.ok && rawPid) {
        const numericId = /^\d+$/.test(rawPid) ? Number(rawPid) : null;
        const norm = normalizeParticipantCode(rawPid);
        const rows = await tx
          .select({
            id: schema.participants.id,
            photoPath: schema.participants.photoPath,
          })
          .from(schema.participants)
          .where(
            numericId
              ? eq(schema.participants.id, numericId)
              : or(
                  eq(schema.participants.tracesId, norm),
                  eq(schema.participants.publicId, norm),
                  eq(schema.participants.participantCode, norm)
                )
          )
          .limit(1);
        return rows[0] ?? null;
      }

      if (lookupSession) {
        const rows = await tx
          .select({
            id: schema.participants.id,
            photoPath: schema.participants.photoPath,
          })
          .from(schema.participants)
          .where(eq(schema.participants.id, lookupSession.pid))
          .limit(1);
        return rows[0] ?? null;
      }

      return null;
    }
  );

  if (!participant || !participant.photoPath) {
    return NextResponse.json({ error: "Photo not found." }, { status: 404, headers: NO_STORE_ADMIN_HEADERS });
  }

  const loaded = await loadPrivateParticipantPhoto(participant.photoPath);
  if (!loaded) {
    return NextResponse.json({ error: "Unable to read photo." }, { status: 404, headers: NO_STORE_ADMIN_HEADERS });
  }

  return new NextResponse(new Uint8Array(loaded.bytes), {
    status: 200,
    headers: {
      "Content-Type": loaded.mimeType,
      "Content-Length": String(loaded.bytes.length),
      "Cache-Control": "private, no-store, no-cache, must-revalidate",
      "X-Content-Type-Options": "nosniff",
      "X-Robots-Tag": "noindex, nofollow, noarchive",
    },
  });
}

export async function POST(request: Request) {
  const rawIp = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const ipHash = hashIpAddress(rawIp) || "local";

  const rl = await consumePostgresRateLimit({
    key: `photo_upload_ip:${ipHash}`,
    limit: 20,
    windowSeconds: 900,
  });
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many photo uploads. Please wait before trying again." },
      { status: 429, headers: NO_STORE_ADMIN_HEADERS }
    );
  }

  const formData = await request.formData().catch(() => null);
  const file = formData?.get("file");
  const mode = String(formData?.get("mode") ?? "registration");

  if (!(file instanceof File)) {
    return NextResponse.json(
      { error: "Image file is required." },
      { status: 400, headers: NO_STORE_ADMIN_HEADERS }
    );
  }

  if (file.size === 0 || file.size > MAX_PARTICIPANT_PHOTO_BYTES) {
    return NextResponse.json(
      { error: "Photo must be non-empty and under 2 MB." },
      { status: 400, headers: NO_STORE_ADMIN_HEADERS }
    );
  }

  const bytes = new Uint8Array(await file.arrayBuffer());

  let stored: { photoPath: string; mimeType: string };
  try {
    stored = await storePrivateParticipantPhoto(bytes);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Invalid image file." },
      { status: 400, headers: NO_STORE_ADMIN_HEADERS }
    );
  }

  if (mode === "lookup") {
    if (!isDatabaseConfigured()) {
      return NextResponse.json(
        { error: "Database unavailable." },
        { status: 503, headers: NO_STORE_ADMIN_HEADERS }
      );
    }
    const cookieStore = await cookies();
    const lookupSession = verifyLookupSessionToken(cookieStore.get(LOOKUP_COOKIE_NAME)?.value);
    if (!lookupSession) {
      return NextResponse.json(
        { error: "Verified Participant Lookup session required." },
        { status: 401, headers: NO_STORE_ADMIN_HEADERS }
      );
    }

    const updated = await withRlsContext(
      { role: "participant", participantId: lookupSession.pid },
      async (tx) => {
        const [existing] = await tx
          .select({ id: schema.participants.id, photoPath: schema.participants.photoPath })
          .from(schema.participants)
          .where(eq(schema.participants.id, lookupSession.pid))
          .limit(1);
        if (!existing) return { status: "NOT_FOUND" as const };
        if (existing.photoPath) return { status: "ALREADY_SET" as const };

        await tx
          .update(schema.participants)
          .set({ photoPath: stored.photoPath, updatedAt: new Date() })
          .where(eq(schema.participants.id, existing.id));

        return { status: "OK" as const };
      }
    );

    if (updated.status === "NOT_FOUND") {
      return NextResponse.json(
        { error: "Participant record not found." },
        { status: 404, headers: NO_STORE_ADMIN_HEADERS }
      );
    }
    if (updated.status === "ALREADY_SET") {
      return NextResponse.json(
        { error: "A verified photo is already on file. Contact festival staff to update it." },
        { status: 409, headers: NO_STORE_ADMIN_HEADERS }
      );
    }

    return NextResponse.json(
      {
        ok: true,
        photoUrl: `/api/participants/photo?v=${Date.now()}`,
      },
      { status: 200, headers: NO_STORE_ADMIN_HEADERS }
    );
  }

  const photoGrant = signPhotoGrantToken(stored.photoPath);
  return NextResponse.json(
    {
      ok: true,
      photoPath: stored.photoPath,
      photoGrant,
      mimeType: stored.mimeType,
    },
    { status: 201, headers: NO_STORE_ADMIN_HEADERS }
  );
}
