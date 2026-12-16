"use client";

import { useState } from "react";
import { Building2, Download, FileSpreadsheet, History, Merge, Users } from "lucide-react";
import { AdminAcknowledgementsCard } from "@/components/admin/AdminAcknowledgementsCard";
import { AdminClubRepsCard } from "@/components/admin/AdminClubRepsCard";
import { AdminPrivacyQueueCard } from "@/components/admin/AdminPrivacyQueueCard";
import { Badge, Card, Input, useToast } from "@/components/ui";

export interface AdminCollegeRow {
  id: number;
  name: string;
  city: string | null;
  status: string;
  active?: boolean;
}

export interface AdminAuditEntry {
  id: number;
  actorEmail: string | null;
  action: string;
  entity: string;
  entityId: string | null;
  createdAtIst: string;
}

export interface AdminPerEventCount {
  slug: string;
  title: string;
  count: number;
  isPublished: boolean;
}

export function AdminP3OperationsPanel({
  colleges: initialColleges,
  auditEntries,
  perEventCounts,
  paymentStats,
}: {
  colleges: AdminCollegeRow[];
  auditEntries: AdminAuditEntry[];
  perEventCounts: AdminPerEventCount[];
  paymentStats: {
    paid: number;
    pending: number;
    failed: number;
    revenueDisplay: string;
  };
}) {
  const { pushToast } = useToast();
  const [collegeRows, setCollegeRows] = useState(initialColleges);
  const [collegeCsv, setCollegeCsv] = useState("");
  const [busyCollegeImport, setBusyCollegeImport] = useState(false);
  const [mergeSourceId, setMergeSourceId] = useState<string>("");
  const [mergeTargetId, setMergeTargetId] = useState<string>("");

  const [draftCsv, setDraftCsv] = useState("");
  const [busyDraft, setBusyDraft] = useState(false);

  const [staffCsv, setStaffCsv] = useState("");
  const [busyStaff, setBusyStaff] = useState(false);
  const [stagedStaff, setStagedStaff] = useState<
    Array<{ id: number; name: string; designation: string; department: string | null; isPublic: boolean }>
  >([]);

  const approveCollege = async (collegeId: number) => {
    const res = await fetch("/api/admin/colleges", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "approve", collegeId }),
    });
    if (!res.ok) {
      pushToast("Failed to approve college.", "error");
      return;
    }
    setCollegeRows((prev) =>
      prev.map((c) => (c.id === collegeId ? { ...c, status: "approved" } : c))
    );
    pushToast("College approved.", "success");
  };

  const importCollegesCsv = async () => {
    if (!collegeCsv.trim()) {
      pushToast("Paste college CSV rows (name,city,state,code).", "warning");
      return;
    }
    setBusyCollegeImport(true);
    try {
      const res = await fetch("/api/admin/colleges", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "csv", csvText: collegeCsv }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        importedCount?: number;
        error?: string;
      };
      if (!res.ok) {
        pushToast(json.error ?? "College CSV import failed.", "error");
        return;
      }
      setCollegeCsv("");
      pushToast(`Imported/updated ${json.importedCount ?? 0} approved college(s).`, "success");
    } finally {
      setBusyCollegeImport(false);
    }
  };

  const toggleCollegeActive = async (collegeId: number, active: boolean) => {
    const res = await fetch("/api/admin/colleges", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "toggle_active", collegeId, active }),
    });
    if (!res.ok) {
      pushToast("Failed to update college active state.", "error");
      return;
    }
    setCollegeRows((prev) =>
      prev.map((c) => (c.id === collegeId ? { ...c, active } : c))
    );
    pushToast(active ? "College activated." : "College deactivated.", "success");
  };

  const mergeColleges = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mergeSourceId || !mergeTargetId || mergeSourceId === mergeTargetId) {
      pushToast("Select two distinct colleges to merge.", "warning");
      return;
    }
    const res = await fetch("/api/admin/colleges", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "merge",
        sourceCollegeId: Number(mergeSourceId),
        targetCollegeId: Number(mergeTargetId),
      }),
    });
    const json = (await res.json().catch(() => ({}))) as { error?: string };
    if (!res.ok) {
      pushToast(json.error ?? "Merge failed.", "error");
      return;
    }
    setCollegeRows((prev) => prev.filter((c) => String(c.id) !== mergeSourceId));
    setMergeSourceId("");
    pushToast("Duplicate college merged cleanly with alias.", "success");
  };

  const stageDraftEvents = async () => {
    if (!draftCsv.trim()) {
      pushToast("Paste event CSV rows first (slug,categorySlug,title,description).", "warning");
      return;
    }
    setBusyDraft(true);
    try {
      const res = await fetch("/api/admin/events/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "csv", csvText: draftCsv }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        error?: string;
        stagedDraftsCount?: number;
      };
      if (!res.ok) {
        pushToast(json.error ?? "Failed to stage draft events.", "error");
        return;
      }
      pushToast(
        `Staged ${json.stagedDraftsCount ?? 0} draft event(s) for review (unpublished).`,
        "success"
      );
      setDraftCsv("");
    } finally {
      setBusyDraft(false);
    }
  };

  const stageDraftStaff = async () => {
    if (!staffCsv.trim()) {
      pushToast("Paste Google Form 5 CSV rows first (name,designation,department,photoUrl).", "warning");
      return;
    }
    setBusyStaff(true);
    try {
      const res = await fetch("/api/admin/team-import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          csvText: staffCsv,
          mapping: {
            name: "name",
            designation: "designation",
            department: "department",
            photoUrl: "photoUrl",
          },
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        error?: string;
        stagedCount?: number;
        drafts?: Array<{ id: number; name: string; designation: string; department: string | null; isPublic: boolean }>;
      };
      if (!res.ok) {
        pushToast(json.error ?? "Failed to stage staff coordinator rows.", "error");
        return;
      }
      setStagedStaff(json.drafts ?? []);
      setStaffCsv("");
      pushToast(`Staged ${json.stagedCount ?? 0} staff profile(s) for review.`, "success");
    } finally {
      setBusyStaff(false);
    }
  };

  const toggleStaffPublish = async (id: number, nextPublic: boolean) => {
    const res = await fetch("/api/admin/team-import", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, isPublic: nextPublic }),
    });
    if (!res.ok) {
      pushToast("Failed to update staff visibility.", "error");
      return;
    }
    setStagedStaff((prev) => prev.map((row) => (row.id === id ? { ...row, isPublic: nextPublic } : row)));
    pushToast(nextPublic ? "Published to /team." : "Hidden from /team.", "success");
  };

  return (
    <div className="space-y-6">
      {/* Payments & Per-Event Participation Breakdown */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card accentVar="var(--teal)" className="space-y-4 p-6">
          <div className="flex items-center justify-between">
            <h2 className="font-[family-name:var(--font-display)] text-lg font-extrabold text-[var(--text)]">
              Payments &amp; Revenue Overview
            </h2>
            <Badge tone="teal">{paymentStats.revenueDisplay}</Badge>
          </div>
          <dl className="grid grid-cols-3 gap-3 text-center text-sm">
            <div className="rounded-[var(--radius-md)] bg-[var(--teal-tint)] p-3">
              <dt className="text-xs font-bold text-[var(--aqua)] uppercase">Paid</dt>
              <dd className="mt-1 text-xl font-extrabold text-[var(--text)]">{paymentStats.paid}</dd>
            </div>
            <div className="rounded-[var(--radius-md)] bg-[var(--gold-tint)] p-3">
              <dt className="text-xs font-bold text-[var(--text)] uppercase">Pending</dt>
              <dd className="mt-1 text-xl font-extrabold text-[var(--text)]">{paymentStats.pending}</dd>
            </div>
            <div className="rounded-[var(--radius-md)] bg-[var(--crimson-tint)] p-3">
              <dt className="text-xs font-bold text-[var(--red)] uppercase">Failed</dt>
              <dd className="mt-1 text-xl font-extrabold text-[var(--text)]">{paymentStats.failed}</dd>
            </div>
          </dl>

          <div className="space-y-2 border-t border-[var(--border-strong)]/10 pt-4">
            <p className="text-xs font-bold text-[var(--text-muted)] uppercase">
              Admin-Only Reports &amp; ID Delivery Export (CSV / PDF / PNG — Audit Logged)
            </p>
            <div className="flex flex-wrap gap-2">
              <a
                href="/api/admin/id-delivery"
                className="inline-flex min-h-9 items-center gap-1 rounded-[var(--radius-pill)] bg-[var(--blue)] px-3 py-1 text-xs font-bold text-[var(--cream)]"
              >
                <Download className="h-3 w-3" aria-hidden="true" />
                <span>ID Delivery List (CSV)</span>
              </a>
              {(["participants", "colleges", "events", "payments"] as const).map((scope) =>
                (["csv", "pdf", "png"] as const).map((fmt) => (
                  <a
                    key={`${scope}-${fmt}`}
                    href={`/api/admin/exports/report?scope=${scope}&format=${fmt}`}
                    className="inline-flex min-h-9 items-center gap-1 rounded-[var(--radius-pill)] border border-[var(--border-strong)]/20 bg-[var(--bg)] px-3 py-1 text-xs font-bold text-[var(--text)] hover:bg-[var(--bg-alt)]"
                  >
                    <Download className="h-3 w-3" aria-hidden="true" />
                    <span>
                      {scope} ({fmt.toUpperCase()})
                    </span>
                  </a>
                ))
              )}
            </div>
          </div>
        </Card>

        <Card accentVar="var(--blue)" className="space-y-3 p-6">
          <h2 className="font-[family-name:var(--font-display)] text-lg font-extrabold text-[var(--text)]">
            Per-Event Registration Counts ({perEventCounts.length})
          </h2>
          <div className="max-h-72 space-y-1.5 overflow-y-auto pr-1 text-xs">
            {perEventCounts.map((ev) => (
              <div
                key={ev.slug}
                className="flex items-center justify-between rounded-[var(--radius-sm)] bg-[var(--bg-alt)] px-3 py-2"
              >
                <span className="font-semibold text-[var(--text)]">
                  {ev.title}{" "}
                  {!ev.isPublished ? (
                    <Badge tone="gold" className="ml-1">
                      DRAFT
                    </Badge>
                  ) : null}
                </span>
                <span className="font-[family-name:var(--font-mono)] font-bold text-[var(--blue-text)]">
                  {ev.count}
                </span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* College Approval & Alias Merge */}
      <Card accentVar="var(--purple)" className="space-y-4 p-6">
        <div className="flex items-center gap-2 text-[var(--violet-text)]">
          <Building2 className="h-5 w-5" aria-hidden="true" />
          <h2 className="font-[family-name:var(--font-display)] text-lg font-extrabold text-[var(--text)]">
            College Approval &amp; Duplicate Alias Merge
          </h2>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <div className="max-h-60 space-y-2 overflow-y-auto text-xs">
            {collegeRows.map((col) => (
              <div
                key={col.id}
                className="flex items-center justify-between gap-2 rounded-[var(--radius-sm)] border border-[var(--border-strong)]/10 bg-[var(--bg-alt)] px-3 py-2"
              >
                <div>
                  <p className="font-bold text-[var(--text)]">{col.name}</p>
                  <p className="text-[var(--text-muted)]">
                    {col.city || "City pending"} · {col.status}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {col.status !== "approved" ? (
                    <button
                      type="button"
                      onClick={() => void approveCollege(col.id)}
                      className="min-h-8 rounded-[var(--radius-pill)] bg-[var(--teal-deep)] px-3 py-1 text-xs font-bold text-white"
                    >
                      Approve
                    </button>
                  ) : (
                    <Badge tone="teal">Approved</Badge>
                  )}
                  <button
                    type="button"
                    onClick={() => void toggleCollegeActive(col.id, col.active === false)}
                    className="min-h-8 rounded-[var(--radius-pill)] border border-[var(--border-strong)]/25 px-2.5 py-1 text-[11px] font-bold text-[var(--text)]"
                  >
                    {col.active === false ? "Activate" : "Deactivate"}
                  </button>
                </div>
              </div>
            ))}
          </div>

          <form onSubmit={mergeColleges} className="space-y-3 rounded-[var(--radius-md)] bg-[var(--bg-alt)] p-4">
            <p className="flex items-center gap-1.5 text-xs font-bold text-[var(--text)] uppercase">
              <Merge className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Merge Duplicate College</span>
            </p>
            <select
              aria-label="Duplicate college to merge"
              value={mergeSourceId}
              onChange={(e) => setMergeSourceId(e.target.value)}
              className="min-h-10 w-full rounded-[var(--radius-md)] border border-[var(--border-strong)]/20 bg-[var(--surface-card)] px-3 text-xs font-semibold"
            >
              <option value="">Select duplicate source college...</option>
              {collegeRows.map((c) => (
                <option key={c.id} value={String(c.id)}>
                  {c.name} ({c.status})
                </option>
              ))}
            </select>
            <select
              aria-label="Target canonical college"
              value={mergeTargetId}
              onChange={(e) => setMergeTargetId(e.target.value)}
              className="min-h-10 w-full rounded-[var(--radius-md)] border border-[var(--border-strong)]/20 bg-[var(--surface-card)] px-3 text-xs font-semibold"
            >
              <option value="">Select canonical target college...</option>
              {collegeRows.map((c) => (
                <option key={c.id} value={String(c.id)}>
                  {c.name} ({c.status})
                </option>
              ))}
            </select>
            <button
              type="submit"
              className="inline-flex min-h-10 w-full items-center justify-center rounded-[var(--radius-pill)] bg-[var(--purple)] px-4 py-2 text-xs font-bold text-[var(--night)]"
            >
              Merge &amp; Record Alias
            </button>
          </form>
        </div>

        <div className="space-y-2 border-t border-[var(--border-strong)]/12 pt-4">
          <p className="text-xs font-bold text-[var(--text)] uppercase">
            Bulk CSV Import Approved Colleges (`name,city,state,code`)
          </p>
          <textarea
            rows={3}
            value={collegeCsv}
            onChange={(e) => setCollegeCsv(e.target.value)}
            placeholder="name,city,state,code&#10;PSG College of Technology,Coimbatore,Tamil Nadu,PSG"
            className="w-full rounded-[var(--radius-md)] border border-[var(--border-strong)]/25 bg-[var(--bg)] p-3 font-[family-name:var(--font-mono)] text-xs text-[var(--text)]"
          />
          <button
            type="button"
            disabled={busyCollegeImport}
            onClick={() => void importCollegesCsv()}
            className="inline-flex min-h-10 items-center gap-2 rounded-[var(--radius-pill)] bg-[var(--blue)] px-4 py-2 text-xs font-bold text-[var(--cream)] disabled:opacity-50"
          >
            <span>{busyCollegeImport ? "Importing..." : "Import Approved Colleges CSV"}</span>
          </button>
        </div>
      </Card>

      {/* Event CSV Draft Stager */}
      <Card accentVar="var(--orange)" className="space-y-3 p-6">
        <div className="flex items-center gap-2 text-[var(--text)]">
          <FileSpreadsheet className="h-5 w-5 text-[var(--orange)]" aria-hidden="true" />
          <h2 className="font-[family-name:var(--font-display)] text-lg font-extrabold">
            Event CSV Import (Staged as DRAFT for Review)
          </h2>
        </div>
        <Input
          label="CSV Header Reminder"
          readOnly
          value="slug,categorySlug,title,description,mode,day,venueName,timeDisplay,maxParticipants"
        />
        <textarea
          rows={3}
          value={draftCsv}
          onChange={(e) => setDraftCsv(e.target.value)}
          placeholder="slug,categorySlug,title,description..."
          className="w-full rounded-[var(--radius-md)] border border-[var(--border-strong)]/20 bg-[var(--bg)] p-3 font-mono text-xs text-[var(--text)]"
        />
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={busyDraft}
            onClick={stageDraftEvents}
            className="inline-flex min-h-10 items-center rounded-[var(--radius-pill)] bg-[var(--blue)] px-5 py-2 text-xs font-bold text-[var(--cream)] disabled:opacity-50"
          >
            {busyDraft ? "Staging..." : "Stage Events into DRAFT Queue"}
          </button>
          <button
            type="button"
            disabled={busyDraft}
            onClick={async () => {
              setBusyDraft(true);
              try {
                const res = await fetch("/api/admin/events/import", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ mode: "rulebook_draft" }),
                });
                const json = (await res.json().catch(() => ({}))) as { error?: string };
                pushToast(
                  json.error ?? "Checked /data/rulebook.pdf draft pipeline.",
                  res.ok ? "success" : "info"
                );
              } finally {
                setBusyDraft(false);
              }
            }}
            className="inline-flex min-h-10 items-center rounded-[var(--radius-pill)] border border-[var(--border-strong)]/25 bg-[var(--bg)] px-4 py-2 text-xs font-bold text-[var(--text)] disabled:opacity-50"
          >
            Check /data/rulebook.pdf Draft Queue
          </button>
        </div>
      </Card>

      {/* Staff Coordinator Import (Google Form 5 — Strictly Whitelisted) */}
      <Card accentVar="var(--magenta)" className="space-y-3 p-6">
        <div className="flex items-center gap-2 text-[var(--text)]">
          <Users className="h-5 w-5 text-[var(--magenta-text)]" aria-hidden="true" />
          <h2 className="font-[family-name:var(--font-display)] text-lg font-extrabold">
            Staff Coordinator Import (Google Form 5 · Whitelisted Fields Only)
          </h2>
        </div>
        <Input
          label="CSV Column Reminder (emails/mobiles ignored for privacy)"
          readOnly
          value="name,designation,department,photoUrl"
        />
        <textarea
          rows={3}
          value={staffCsv}
          onChange={(e) => setStaffCsv(e.target.value)}
          placeholder="name,designation,department,photoUrl"
          className="w-full rounded-[var(--radius-md)] border border-[var(--border-strong)]/20 bg-[var(--bg)] p-3 font-mono text-xs text-[var(--text)]"
        />
        <button
          type="button"
          disabled={busyStaff}
          onClick={stageDraftStaff}
          className="inline-flex min-h-10 items-center rounded-[var(--radius-pill)] bg-ember px-5 py-2 text-xs font-extrabold text-[var(--night)] shadow-ember disabled:opacity-50"
        >
          {busyStaff ? "Importing..." : "Stage Staff Profiles (Unpublished)"}
        </button>
        {stagedStaff.length > 0 ? (
          <ul className="space-y-2 border-t border-[var(--border-strong)]/10 pt-3 text-xs">
            {stagedStaff.map((row) => (
              <li key={row.id} className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-md)] bg-[var(--bg-alt)] px-3 py-2">
                <div>
                  <span className="font-bold text-[var(--text)]">{row.name}</span> · {row.designation}
                  {row.department ? ` (${row.department})` : ""}
                </div>
                <button
                  type="button"
                  onClick={() => toggleStaffPublish(row.id, !row.isPublic)}
                  className="rounded-[var(--radius-pill)] border border-[var(--border-strong)]/20 bg-[var(--bg)] px-3 py-1 font-bold text-[var(--text)]"
                >
                  {row.isPublic ? "Hide from /team" : "Publish to /team"}
                </button>
              </li>
            ))}
          </ul>
        ) : null}
      </Card>

      {/* Club Representatives (Meet Our Team) */}
      <AdminClubRepsCard />

      {/* Music & Dance Acknowledgements */}
      <AdminAcknowledgementsCard />

      {/* DPDP Privacy Queue */}
      <AdminPrivacyQueueCard />

      {/* Audit Log Viewer */}
      <Card className="space-y-4 p-6">
        <div className="flex items-center gap-2 text-[var(--blue-text)]">
          <History className="h-5 w-5" aria-hidden="true" />
          <h2 className="font-[family-name:var(--font-display)] text-lg font-extrabold text-[var(--text)]">
            Security &amp; Operations Audit Log
          </h2>
        </div>
        {auditEntries.length === 0 ? (
          <p className="text-sm text-[var(--text-muted)]">No audit entries recorded yet.</p>
        ) : (
          <div className="max-h-72 overflow-x-auto overflow-y-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--border-strong)]/15 font-bold text-[var(--text-muted)] uppercase">
                  <th className="py-2 pr-3">Time (IST)</th>
                  <th className="py-2 pr-3">Actor</th>
                  <th className="py-2 pr-3">Action</th>
                  <th className="py-2 pr-3">Entity</th>
                  <th className="py-2">Record</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--ivory)]/10">
                {auditEntries.map((row) => (
                  <tr key={row.id}>
                    <td className="py-2 pr-3 font-mono text-[var(--text-muted)]">
                      {row.createdAtIst}
                    </td>
                    <td className="py-2 pr-3">{row.actorEmail ?? "system"}</td>
                    <td className="py-2 pr-3 font-bold text-[var(--blue-text)]">{row.action}</td>
                    <td className="py-2 pr-3">{row.entity}</td>
                    <td className="py-2 font-mono">{row.entityId ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
