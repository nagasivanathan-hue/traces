import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { z } from "zod";
import { formatIstTimestamp } from "@/config/pricing";
import { isDatabaseConfigured } from "@/db";
import { withRlsContext } from "@/db/rls";
import * as schema from "@/db/schema";
import { requireAdminApiUser } from "@/lib/admin-guard";
import { recordAuditLog } from "@/lib/audit";
import { formatRetentionCutoffIst, isRetentionWindowExpired } from "@/lib/dpdp";
import { getEnv } from "@/lib/env";
import { canManageRoles } from "@/lib/rbac";

const patchPrivacySchema = z.object({
  requestId: z.number().int().positive(),
  action: z.enum(["approve", "reject", "purge"]),
  notes: z.string().trim().max(300).optional(),
});

export async function GET() {
  const guard = await requireAdminApiUser({ permissionCheck: canManageRoles });
  if ("response" in guard) return guard.response;

  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "Database not configured." }, { status: 503 });
  }

  const env = getEnv();
  const rows = await withRlsContext(
    { role: "super_admin", userId: guard.user.id },
    (tx) =>
      tx
        .select()
        .from(schema.deletionRequests)
        .orderBy(desc(schema.deletionRequests.requestedAt))
        .limit(100)
  );

  return NextResponse.json(
    {
      retentionDays: env.DATA_RETENTION_DAYS,
      retentionCutoffIst: formatRetentionCutoffIst(env.DATA_RETENTION_DAYS),
      retentionExpiredNow: isRetentionWindowExpired(new Date(), env.DATA_RETENTION_DAYS),
      requests: rows.map((r) => ({
        id: r.id,
        participantId: r.participantId,
        publicId: r.publicId,
        reason: r.reason,
        status: r.status,
        requestedAtIst: formatIstTimestamp(r.requestedAt),
        resolvedAtIst: r.resolvedAt ? formatIstTimestamp(r.resolvedAt) : null,
        notes: r.notes,
      })),
    },
    { status: 200, headers: { "Cache-Control": "no-store" } }
  );
}

export async function PATCH(request: Request) {
  const guard = await requireAdminApiUser({ permissionCheck: canManageRoles });
  if ("response" in guard) return guard.response;

  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "Database not configured." }, { status: 503 });
  }

  const body = await request.json().catch(() => null);
  const parsed = patchPrivacySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid DPDP action payload." }, { status: 400 });
  }

  const nextStatus =
    parsed.data.action === "approve"
      ? "approved"
      : parsed.data.action === "reject"
        ? "rejected"
        : "purged";

  const outcome = await withRlsContext(
    { role: "super_admin", userId: guard.user.id },
    async (tx) => {
      const [existing] = await tx
        .select()
        .from(schema.deletionRequests)
        .where(eq(schema.deletionRequests.id, parsed.data.requestId))
        .limit(1);

      if (!existing) {
        return { notFound: true as const };
      }

      if (parsed.data.action === "purge" && existing.participantId) {
        await tx
          .update(schema.participants)
          .set({
            fullName: "[REDACTED BY DPDP ERASURE]",
            phone: "[REDACTED]",
            email: null,
            dob: null,
            department: null,
            profileImageUrl: null,
            collegeIdCardUrl: null,
            deletedAt: new Date(),
            updatedAt: new Date(),
          })
          .where(eq(schema.participants.id, existing.participantId));
      }

      await tx
        .update(schema.deletionRequests)
        .set({
          status: nextStatus,
          resolvedAt: new Date(),
          resolvedByUserId: guard.user.id,
          notes: parsed.data.notes ?? existing.notes,
        })
        .where(eq(schema.deletionRequests.id, existing.id));

      return { notFound: false as const, existing };
    }
  );

  if (outcome.notFound) {
    return NextResponse.json({ error: "Deletion request not found." }, { status: 404 });
  }

  await recordAuditLog({
    actorUserId: guard.user.id,
    actorEmail: guard.user.email,
    action: `dpdp_${parsed.data.action}`,
    entity: "deletion_requests",
    entityId: String(parsed.data.requestId),
    before: { status: outcome.existing.status },
    after: { status: nextStatus, publicId: outcome.existing.publicId },
  });

  return NextResponse.json(
    { updated: true, requestId: parsed.data.requestId, status: nextStatus },
    { status: 200, headers: { "Cache-Control": "no-store" } }
  );
}
