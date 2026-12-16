import { NextResponse } from "next/server";
import { and, desc, eq, or } from "drizzle-orm";
import { isDatabaseConfigured } from "@/db";
import { withRlsContext } from "@/db/rls";
import * as schema from "@/db/schema";
import { requireAdminApiUser } from "@/lib/admin-guard";
import {
  parseAcknowledgementFilename,
  storePrivateAcknowledgementPdf,
} from "@/lib/acknowledgements/storage";
import { recordAuditLog } from "@/lib/audit";
import { canAccessAdminDashboard, canManageEventsAndSchedule } from "@/lib/rbac";

export async function GET() {
  const gate = await requireAdminApiUser({ permissionCheck: canAccessAdminDashboard });
  if ("response" in gate) return gate.response;
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "Database not configured." }, { status: 503 });
  }

  const rows = await withRlsContext(
    { role: "super_admin", userId: gate.user.id },
    async (tx) =>
      tx
        .select({
          id: schema.acknowledgements.id,
          publicId: schema.acknowledgements.publicId,
          category: schema.acknowledgements.category,
          originalFilename: schema.acknowledgements.originalFilename,
          fileSizeBytes: schema.acknowledgements.fileSizeBytes,
          uploadedAt: schema.acknowledgements.uploadedAt,
        })
        .from(schema.acknowledgements)
        .orderBy(desc(schema.acknowledgements.uploadedAt))
        .limit(200)
  );

  return NextResponse.json({ acknowledgements: rows });
}

export async function POST(request: Request) {
  const gate = await requireAdminApiUser({ permissionCheck: canManageEventsAndSchedule });
  if ("response" in gate) return gate.response;
  const user = gate.user;

  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "Database not configured." }, { status: 503 });
  }

  const formData = await request.formData().catch(() => null);
  if (!formData) {
    return NextResponse.json({ error: "Multipart form data expected." }, { status: 400 });
  }

  const files = formData
    .getAll("files")
    .filter((entry): entry is File => entry instanceof File);

  if (files.length === 0) {
    return NextResponse.json(
      { error: "Select at least one PDF named <ID>-music.pdf or <ID>-dance.pdf." },
      { status: 400 }
    );
  }

  const uploaded: Array<{ filename: string; publicId: string; category: string }> = [];
  const rejected: Array<{ filename: string; reason: string }> = [];

  for (const file of files) {
    const parsedName = parseAcknowledgementFilename(file.name);
    if (!parsedName) {
      rejected.push({
        filename: file.name,
        reason: "Filename must match <RegistrationID>-music.pdf or <RegistrationID>-dance.pdf.",
      });
      continue;
    }

    try {
      const rawBytes = new Uint8Array(await file.arrayBuffer());
      const { storageKey, fileSizeBytes } = await storePrivateAcknowledgementPdf({
        publicId: parsedName.publicId,
        category: parsedName.category,
        rawBytes,
      });

      const matched = await withRlsContext(
        { role: "super_admin", userId: user.id },
        async (tx) => {
          const [participant] = await tx
            .select({
              id: schema.participants.id,
              publicId: schema.participants.publicId,
              registrationId: schema.participants.registrationId,
            })
            .from(schema.participants)
            .where(
              or(
                eq(schema.participants.registrationId, parsedName.publicId),
                eq(schema.participants.publicId, parsedName.publicId),
                eq(schema.participants.participantCode, parsedName.publicId)
              )
            )
            .limit(1);

          if (!participant) return null;

          const canonicalId =
            participant.registrationId ?? participant.publicId ?? parsedName.publicId;
          const [existing] = await tx
            .select()
            .from(schema.acknowledgements)
            .where(
              and(
                eq(schema.acknowledgements.publicId, canonicalId),
                eq(schema.acknowledgements.category, parsedName.category)
              )
            )
            .limit(1);

          if (existing) {
            await tx
              .update(schema.acknowledgements)
              .set({
                participantId: participant.id,
                storageKey,
                originalFilename: file.name,
                mimeType: "application/pdf",
                fileSizeBytes,
                uploadedByUserId: user.id,
                uploadedAt: new Date(),
              })
              .where(eq(schema.acknowledgements.id, existing.id));
          } else {
            await tx.insert(schema.acknowledgements).values({
              participantId: participant.id,
              publicId: canonicalId,
              category: parsedName.category,
              storageKey,
              originalFilename: file.name,
              mimeType: "application/pdf",
              fileSizeBytes,
              uploadedByUserId: user.id,
            });
          }
          return canonicalId;
        }
      );

      if (!matched) {
        rejected.push({
          filename: file.name,
          reason: `No participant found with ID ${parsedName.publicId}.`,
        });
        continue;
      }

      uploaded.push({
        filename: file.name,
        publicId: matched,
        category: parsedName.category,
      });
    } catch (err) {
      rejected.push({
        filename: file.name,
        reason: err instanceof Error ? err.message : "Upload failed.",
      });
    }
  }

  if (uploaded.length > 0) {
    await recordAuditLog({
      actorUserId: user.id,
      actorEmail: user.email,
      action: "acknowledgement_bulk_upload",
      entity: "acknowledgements",
      entityId: `${uploaded.length} files`,
      after: { uploadedCount: uploaded.length, rejectedCount: rejected.length },
    });
  }

  return NextResponse.json(
    {
      uploaded,
      rejected,
    },
    { status: uploaded.length > 0 ? 200 : 400 }
  );
}
