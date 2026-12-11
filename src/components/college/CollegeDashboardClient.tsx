"use client";

import { Download } from "lucide-react";
import { Badge, Card } from "@/components/ui";

export interface CollegeParticipantRow {
  participantCode: string;
  fullName: string;
  department: string | null;
  yearOfStudy: string | null;
  registrationStatus: string;
  registeredEvents: string[];
  attendanceCount: number;
}

export function CollegeDashboardClient({
  collegeName,
  rows,
}: {
  collegeName: string;
  rows: CollegeParticipantRow[];
}) {
  const handleExportCsv = () => {
    const header = ["Participant ID", "Full Name", "Department", "Year", "Status", "Events", "Check-Ins"];
    const lines = [
      header.join(","),
      ...rows.map((r) =>
        [
          r.participantCode,
          `"${r.fullName.replace(/"/g, '""')}"`,
          `"${(r.department ?? "").replace(/"/g, '""')}"`,
          `"${(r.yearOfStudy ?? "").replace(/"/g, '""')}"`,
          r.registrationStatus,
          `"${r.registeredEvents.join("; ").replace(/"/g, '""')}"`,
          String(r.attendanceCount),
        ].join(",")
      ),
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${collegeName.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-participants.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Card className="p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-[family-name:var(--font-display)] text-xl font-extrabold text-[var(--text)]">
          Delegation Roster ({rows.length})
        </h2>
        <button
          type="button"
          onClick={handleExportCsv}
          className="inline-flex min-h-10 items-center gap-1.5 rounded-[var(--radius-pill)] bg-[var(--blue)] px-4 py-1.5 text-xs font-bold text-[var(--cream)]"
        >
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Export CSV</span>
        </button>
      </div>

      {rows.length === 0 ? (
        <p className="mt-4 text-sm text-[var(--text-muted)]">
          No participants from {collegeName} have registered yet.
        </p>
      ) : (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--border-strong)]/15 text-xs font-bold text-[var(--text-muted)] uppercase">
                <th className="py-2 pr-4">Participant ID</th>
                <th className="py-2 pr-4">Name</th>
                <th className="py-2 pr-4">Department</th>
                <th className="py-2 pr-4">Events</th>
                <th className="py-2 pr-4">Status</th>
                <th className="py-2">Attendance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--ivory)]/10">
              {rows.map((r) => (
                <tr key={r.participantCode}>
                  <td className="py-3 pr-4 font-[family-name:var(--font-mono)] font-bold text-[var(--magenta-text)]">
                    {r.participantCode}
                  </td>
                  <td className="py-3 pr-4 font-semibold text-[var(--text)]">{r.fullName}</td>
                  <td className="py-3 pr-4 text-[var(--text-muted)]">
                    {[r.department, r.yearOfStudy].filter(Boolean).join(" · ") || "—"}
                  </td>
                  <td className="py-3 pr-4 text-xs text-[var(--text)]">
                    {r.registeredEvents.join(", ") || "—"}
                  </td>
                  <td className="py-3 pr-4">
                    <Badge tone="teal">{r.registrationStatus}</Badge>
                  </td>
                  <td className="py-3 font-mono text-xs font-bold">{r.attendanceCount}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}
