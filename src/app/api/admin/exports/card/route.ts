import { NextResponse } from "next/server";
import { eq, or } from "drizzle-orm";
import { eventsData } from "@/data/events";
import { isDatabaseConfigured } from "@/db";
import { withRlsContext } from "@/db/rls";
import * as schema from "@/db/schema";
import {
  renderParticipantIdCardPdf,
  renderParticipantIdCardPng,
} from "@/lib/admin/exports";
import { requireAdminApiUser } from "@/lib/admin-guard";
import { recordAuditLog } from "@/lib/audit";
import { normalizeParticipantCode } from "@/lib/participant-id";
import { signPassPayload } from "@/lib/pass";
import { canAccessAdminDashboard } from "@/lib/rbac";

export async function GET(request: Request) {
  const gate = await requireAdminApiUser({ permissionCheck: canAccessAdminDashboard });
  if ("response" in gate) return gate.response;
  const user = gate.user;

  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "Database not configured." }, { status: 503 });
  }

  const url = new URL(request.url);
  const rawId = url.searchParams.get("participantId")?.trim();
  const format = url.searchParams.get("format") === "png" ? "png" : "pdf";
  if (!rawId) {
    return NextResponse.json({ error: "participantId query parameter required." }, { status: 400 });
  }

  const normId = normalizeParticipantCode(rawId);
  const data = await withRlsContext(
    { role: "super_admin", userId: user.id },
    async (tx) => {
      const [participant] = await tx
        .select()
        .from(schema.participants)
        .where(
          or(
            eq(schema.participants.publicId, normId),
            eq(schema.participants.participantCode, normId)
          )
        )
        .limit(1);
      if (!participant) return null;

      const [reg] = await tx
        .select()
        .from(schema.registrations)
        .where(eq(schema.registrations.leaderParticipantId, participant.id))
        .limit(1);

      const [evRows, dbEvents] = await Promise.all([
        tx
          .select({ eventSlug: schema.eventRegistrations.eventSlug })
          .from(schema.eventRegistrations)
          .where(eq(schema.eventRegistrations.participantId, participant.id)),
        tx.select({ slug: schema.events.slug, title: schema.events.title }).from(schema.events),
      ]);

      const titleBySlug = new Map(dbEvents.map((e) => [e.slug, e.title]));
      const slugs = Array.from(
        new Set([...(reg?.selectedEventSlugs ?? []), ...evRows.map((r) => r.eventSlug)])
      );
      const eventTitles = slugs.map(
        (s) => titleBySlug.get(s) ?? eventsData.find((e) => e.slug === s)?.title ?? s
      );
      const displayId = participant.publicId || participant.participantCode;

      const qrValue = signPassPayload({
        passCode: `PASS-${displayId}`,
        regCode: displayId,
        holderName: participant.fullName,
        issuedAt: participant.createdAt.toISOString(),
      });

      return {
        publicId: displayId,
        fullName: participant.fullName,
        collegeName: participant.collegeName,
        department: participant.department,
        yearOfStudy: participant.yearOfStudy,
        entitlement: participant.entitlement,
        paymentStatus: reg?.status ?? "pending",
        eventTitles,
        qrValue,
      };
    }
  );

  if (!data) {
    return NextResponse.json({ error: "Participant not found." }, { status: 404 });
  }

  await recordAuditLog({
    actorUserId: user.id,
    actorEmail: user.email,
    action: `export_participant_card_${format}`,
    entity: "participants",
    entityId: data.publicId,
    after: { format },
  });

  if (format === "png") {
    const pngBuffer = renderParticipantIdCardPng(data);
    return new NextResponse(new Uint8Array(pngBuffer), {
      status: 200,
      headers: {
        "Content-Type": "image/png",
        "Content-Disposition": `attachment; filename="${data.publicId}-card.png"`,
        "Cache-Control": "no-store",
        "X-Robots-Tag": "noindex, nofollow, noarchive",
      },
    });
  }

  const pdfBytes = await renderParticipantIdCardPdf(data);
  return new NextResponse(Buffer.from(pdfBytes), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${data.publicId}-card.pdf"`,
      "Cache-Control": "no-store",
      "X-Robots-Tag": "noindex, nofollow, noarchive",
    },
  });
}
