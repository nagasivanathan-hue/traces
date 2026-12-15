import crypto from "node:crypto";
import { headers } from "next/headers";
import { isDatabaseConfigured } from "@/db";
import { withRlsContext } from "@/db/rls";
import * as schema from "@/db/schema";

export interface AuditLogInput {
  actorUserId?: string | null;
  actorEmail?: string | null;
  action: string;
  entity: string;
  entityId?: string | null;
  before?: Record<string, unknown> | null;
  after?: Record<string, unknown> | null;
  requestIp?: string | null;
}

export function hashIpAddress(rawIp: string | null | undefined): string | null {
  if (!rawIp || !rawIp.trim()) return null;
  const salt =
    process.env.IP_HASH_SALT ||
    process.env.BETTER_AUTH_SECRET ||
    "traces-2027-dev-ip-salt";
  return crypto.createHmac("sha256", salt).update(rawIp.trim()).digest("hex").slice(0, 32);
}

export async function extractClientIpHash(): Promise<string | null> {
  try {
    const hdrs = await headers();
    const forwarded = hdrs.get("x-forwarded-for");
    const ip = forwarded?.split(",")[0]?.trim() || hdrs.get("x-real-ip");
    return hashIpAddress(ip);
  } catch {
    return null;
  }
}

/**
 * Records every admin write and sensitive security action into `audit_log`
 * (and legacy `audit_logs` for backward compatibility).
 */
export async function recordAuditLog(input: AuditLogInput): Promise<void> {
  if (!isDatabaseConfigured()) return;
  const ipHash = input.requestIp ? hashIpAddress(input.requestIp) : await extractClientIpHash();

  await withRlsContext(
    { role: "system_worker", userId: input.actorUserId ?? null },
    async (tx) => {
      await tx.insert(schema.auditLog).values({
        actorUserId: input.actorUserId ?? null,
        actorEmail: input.actorEmail ?? null,
        action: input.action,
        entity: input.entity,
        entityId: input.entityId ?? null,
        beforeJson: input.before ?? null,
        afterJson: input.after ?? null,
        ipHash,
      });

      await tx.insert(schema.adminAuditLog).values({
        actorUserId: input.actorUserId ?? null,
        actorEmail: input.actorEmail ?? null,
        action: input.action,
        targetType: input.entity,
        targetId: input.entityId ?? null,
        before: input.before ?? null,
        after: input.after ?? null,
      });

      await tx.insert(schema.auditLogs).values({
        userId: input.actorUserId ?? null,
        action: input.action,
        affectedEntity: input.entity,
        affectedRecordId: input.entityId ?? input.action,
        detailsJson: {
          actorEmail: input.actorEmail ?? null,
          before: input.before ?? null,
          after: input.after ?? null,
          ipHash,
        },
      });
    }
  );
}
