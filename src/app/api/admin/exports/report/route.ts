import { NextResponse } from "next/server";
import { asc, desc } from "drizzle-orm";
import { formatInrFromPaise, formatIstTimestamp } from "@/config/pricing";
import { isDatabaseConfigured } from "@/db";
import { withRlsContext } from "@/db/rls";
import * as schema from "@/db/schema";
import {
  renderAdminSummaryPng,
  renderAdminTablePdf,
  rowsToCsv,
} from "@/lib/admin/exports";
import { requireAdminApiUser } from "@/lib/admin-guard";
import { recordAuditLog } from "@/lib/audit";
import { canAccessAdminDashboard } from "@/lib/rbac";

export async function GET(request: Request) {
  const gate = await requireAdminApiUser({ permissionCheck: canAccessAdminDashboard });
  if ("response" in gate) return gate.response;
  const user = gate.user;

  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "Database not configured." }, { status: 503 });
  }

  const url = new URL(request.url);
  const scope = url.searchParams.get("scope") || "participants";
  const format = url.searchParams.get("format") || "csv";

  const { title, headers, rows } = await withRlsContext(
    { role: "super_admin", userId: user.id },
    async (tx) => {
      if (scope === "colleges") {
        const [cols, parts] = await Promise.all([
          tx.select().from(schema.colleges).orderBy(asc(schema.colleges.name)),
          tx.select().from(schema.participants),
        ]);
        const countByCol = new Map<string, number>();
        for (const p of parts) {
          countByCol.set(p.collegeName, (countByCol.get(p.collegeName) ?? 0) + 1);
        }
        return {
          title: "TRACES '27 — College-Wise Participation Report",
          headers: ["College Name", "City", "Status", "Participants"],
          rows: cols.map((c) => [
            c.name,
            c.city ?? "",
            c.status,
            String(countByCol.get(c.name) ?? 0),
          ]),
        };
      }

      if (scope === "events") {
        const [evs, evRegs] = await Promise.all([
          tx.select().from(schema.events).orderBy(asc(schema.events.day), asc(schema.events.title)),
          tx.select().from(schema.eventRegistrations),
        ]);
        const countBySlug = new Map<string, number>();
        for (const r of evRegs) {
          countBySlug.set(r.eventSlug, (countBySlug.get(r.eventSlug) ?? 0) + 1);
        }
        return {
          title: "TRACES '27 — Event-Wise Participation Report",
          headers: ["Slug", "Event Title", "Day", "Venue", "Status", "Participants"],
          rows: evs.map((e) => [
            e.slug,
            e.title,
            `Day ${e.day}`,
            e.venueName ?? "TBA",
            e.registrationStatus,
            String(countBySlug.get(e.slug) ?? 0),
          ]),
        };
      }

      if (scope === "payments") {
        const pays = await tx
          .select()
          .from(schema.payments)
          .orderBy(desc(schema.payments.createdAt));
        return {
          title: "TRACES '27 — Registration & Payment Report",
          headers: ["Payment ID", "Provider", "Amount", "Status", "Gateway Ref", "Created (IST)"],
          rows: pays.map((p) => [
            String(p.id),
            p.provider,
            formatInrFromPaise(p.amountPaise),
            p.status,
            p.gatewayPaymentId || p.utrReference || p.providerPaymentId || "—",
            formatIstTimestamp(p.createdAt),
          ]),
        };
      }

      const [parts, regs] = await Promise.all([
        tx.select().from(schema.participants).orderBy(asc(schema.participants.id)),
        tx.select().from(schema.registrations),
      ]);
      const regByLeader = new Map(regs.map((r) => [r.leaderParticipantId, r]));
      return {
        title: "TRACES '27 — Participant Master List",
        headers: ["Participant ID", "Full Name", "Mobile", "College", "Package", "Status"],
        rows: parts.map((p) => {
          const r = regByLeader.get(p.id);
          return [
            p.publicId || p.participantCode,
            p.fullName,
            p.phone,
            p.collegeName,
            p.entitlement,
            r?.status ?? "pending",
          ];
        }),
      };
    }
  );

  await recordAuditLog({
    actorUserId: user.id,
    actorEmail: user.email,
    action: "admin_report_exported",
    entity: scope,
    after: { scope, format, rowsCount: rows.length },
  });

  const subtitle = `Generated IST ${formatIstTimestamp(new Date())} · Rows: ${rows.length}`;

  if (format === "pdf") {
    const pdfBytes = await renderAdminTablePdf({ title, subtitle, headers, rows });
    return new NextResponse(Buffer.from(pdfBytes), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="traces-27-${scope}.pdf"`,
        "Cache-Control": "no-store",
        "X-Robots-Tag": "noindex, nofollow, noarchive",
      },
    });
  }

  if (format === "png") {
    const pngBuffer = renderAdminSummaryPng({
      title,
      subtitle,
      lines: [
        headers.join(" | "),
        ...rows.map((r) => r.join(" | ")),
      ],
    });
    return new NextResponse(new Uint8Array(pngBuffer), {
      status: 200,
      headers: {
        "Content-Type": "image/png",
        "Content-Disposition": `attachment; filename="traces-27-${scope}.png"`,
        "Cache-Control": "no-store",
        "X-Robots-Tag": "noindex, nofollow, noarchive",
      },
    });
  }

  const csv = rowsToCsv(headers, rows);
  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="traces-27-${scope}.csv"`,
      "Cache-Control": "no-store",
      "X-Robots-Tag": "noindex, nofollow, noarchive",
    },
  });
}
