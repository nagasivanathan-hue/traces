"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Download,
  Megaphone,
  QrCode,
  Search,
  ShieldCheck,
  Sliders,
  Trophy,
  Users,
} from "lucide-react";
import { AdminP2OperationsPanel } from "@/components/admin/AdminP2OperationsPanel";
import {
  AdminP3OperationsPanel,
  type AdminAuditEntry,
  type AdminCollegeRow,
  type AdminPerEventCount,
} from "@/components/admin/AdminP3OperationsPanel";
import { Badge, Card, Input, Tabs, useToast } from "@/components/ui";
import { EVENT_STATUS_LABELS, type EventLifecycleStatus } from "@/data/events";

export interface AdminParticipantSummary {
  id: number;
  participantCode: string;
  fullName: string;
  phone: string;
  email: string | null;
  collegeName: string;
  department: string | null;
  entitlement: string;
  status: string;
  events: string[];
  eventSlugs: string[];
}

export interface AdminEventSummary {
  slug: string;
  title: string;
  day: number;
  timeDisplay: string;
  venueName: string;
  registrationStatus: string;
  eventStatus: string;
}

export interface AdminResultRow {
  id: number;
  eventSlug: string;
  participantOrTeam: string;
  college: string | null;
  position: number;
  awardCategory: string;
  points: number;
  published: boolean;
}

export interface AdminDashboardClientProps {
  metrics: {
    participants: number;
    registrations: number;
    colleges: number;
    attendance: number;
    publishedResults: number;
    events: number;
  };
  participants: AdminParticipantSummary[];
  events: AdminEventSummary[];
  results: AdminResultRow[];
  colleges: AdminCollegeRow[];
  auditEntries: AdminAuditEntry[];
  perEventCounts: AdminPerEventCount[];
  paymentStats: {
    paid: number;
    pending: number;
    failed: number;
    revenueDisplay: string;
  };
  pointsConfig?: Array<{ position: number; label: string; points: number }>;
  isSuperAdmin: boolean;
}

export function AdminDashboardClient({
  metrics,
  participants: initialParticipants,
  events,
  results: initialResults,
  colleges: collegeRows,
  auditEntries,
  perEventCounts,
  paymentStats,
  pointsConfig: initialPointsConfig = [
    { position: 1, label: "Winner (1st Place)", points: 10 },
    { position: 2, label: "Runner-up (2nd Place)", points: 7 },
    { position: 3, label: "Second Runner-up (3rd Place)", points: 5 },
    { position: 4, label: "Other / Special Mention", points: 2 },
  ],
  isSuperAdmin,
}: AdminDashboardClientProps) {
  const { pushToast } = useToast();
  const [searchQuery, setSearchQuery] = useState("");
  const [collegeFilter, setCollegeFilter] = useState("all");
  const [eventFilter, setEventFilter] = useState("all");
  const [participantRows, setParticipantRows] = useState(initialParticipants);
  const [eventRows, setEventRows] = useState(events);
  const [resultRows, setResultRows] = useState(initialResults);

  // Announcement form state
  const [annTitle, setAnnTitle] = useState("");
  const [annBody, setAnnBody] = useState("");
  const [annAudience, setAnnAudience] = useState<"all" | "college" | "event" | "coordinators">("all");

  // Result entry state
  const [tiers, setTiers] = useState(initialPointsConfig);
  const [savingTiers, setSavingTiers] = useState(false);
  const [resEventSlug, setResEventSlug] = useState(events[0]?.slug ?? "");
  const [resWinnerName, setResWinnerName] = useState("");
  const [resCollege, setResCollege] = useState("");
  const [resPosition, setResPosition] = useState(1);
  const [resPoints, setResPoints] = useState(initialPointsConfig[0]?.points ?? 10);
  const [resPublishNow, setResPublishNow] = useState(true);

  // Role assignment state
  const [roleEmail, setRoleEmail] = useState("");
  const [roleType, setRoleType] = useState("event_coordinator");
  const [roleCollege, setRoleCollege] = useState("");

  const colleges = useMemo(
    () => Array.from(new Set(participantRows.map((p) => p.collegeName))).sort(),
    [participantRows]
  );

  const filteredParticipants = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return participantRows.filter((p) => {
      if (collegeFilter !== "all" && p.collegeName !== collegeFilter) return false;
      if (eventFilter !== "all" && !p.eventSlugs.includes(eventFilter)) return false;
      if (!q) return true;
      return `${p.participantCode} ${p.fullName} ${p.phone} ${p.collegeName} ${p.department ?? ""}`
        .toLowerCase()
        .includes(q);
    });
  }, [participantRows, searchQuery, collegeFilter, eventFilter]);

  const handleUpdatePaymentStatus = async (participantId: number, paymentStatus: string) => {
    const res = await fetch("/api/admin/participants", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ participantId, paymentStatus }),
    });
    if (!res.ok) {
      pushToast("Failed to update participant payment status.", "error");
      return;
    }
    setParticipantRows((prev) =>
      prev.map((p) => (p.id === participantId ? { ...p, status: paymentStatus } : p))
    );
    pushToast(`Updated status to ${paymentStatus}.`, "success");
  };

  const handleStatusChange = async (slug: string, nextStatus: EventLifecycleStatus) => {
    const res = await fetch("/api/admin/events", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ slug, registrationStatus: nextStatus, eventStatus: nextStatus }),
    });
    if (!res.ok) {
      pushToast("Unable to update event status.", "error");
      return;
    }
    setEventRows((prev) =>
      prev.map((ev) =>
        ev.slug === slug
          ? { ...ev, registrationStatus: nextStatus, eventStatus: nextStatus }
          : ev
      )
    );
    pushToast(`Updated ${slug} status to ${EVENT_STATUS_LABELS[nextStatus]}.`, "success");
  };

  const handlePublishResult = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/results", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        eventSlug: resEventSlug,
        participantOrTeam: resWinnerName,
        college: resCollege || undefined,
        position: resPosition,
        awardCategory:
          resPosition === 1
            ? "Winner"
            : resPosition === 2
              ? "Runner-up"
              : resPosition === 3
                ? "Second Runner-up"
                : "Special Mention",
        points: resPoints,
        publish: resPublishNow,
      }),
    });
    const json = (await res.json().catch(() => ({}))) as {
      result?: AdminResultRow;
      error?: string;
    };
    if (!res.ok || !json.result) {
      pushToast(json.error ?? "Failed to save result.", "error");
      return;
    }
    setResultRows((prev) => [json.result!, ...prev]);
    setResWinnerName("");
    setResCollege("");
    pushToast(
      resPublishNow
        ? "Result published and points credited to ledger."
        : "Result saved as Draft for review.",
      "success"
    );
  };

  const handleToggleResultPublish = async (id: number, nextPublished: boolean) => {
    const res = await fetch("/api/admin/results", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, published: nextPublished }),
    });
    const json = (await res.json().catch(() => ({}))) as {
      result?: AdminResultRow;
      ledgerAction?: string;
      error?: string;
    };
    if (!res.ok || !json.result) {
      pushToast(json.error ?? "Failed to update result visibility.", "error");
      return;
    }
    setResultRows((prev) => prev.map((r) => (r.id === id ? json.result! : r)));
    pushToast(
      nextPublished
        ? "Result approved & published to leaderboard."
        : "Result unpublished and reversing entry recorded in points_ledger.",
      "success"
    );
  };

  const handleSavePointsConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingTiers(true);
    try {
      const res = await fetch("/api/admin/points-config", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tiers }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        tiers?: Array<{ position: number; label: string; points: number }>;
        error?: string;
      };
      if (!res.ok || !json.tiers) {
        pushToast(json.error ?? "Failed to update points configuration.", "error");
        return;
      }
      setTiers(json.tiers);
      pushToast("Points configuration updated & audited.", "success");
    } finally {
      setSavingTiers(false);
    }
  };

  const handleCreateAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/announcements", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: annTitle,
        body: annBody,
        targetAudience: annAudience,
        published: true,
      }),
    });
    if (!res.ok) {
      pushToast("Failed to publish announcement.", "error");
      return;
    }
    setAnnTitle("");
    setAnnBody("");
    pushToast("Announcement published.", "success");
  };

  const handleAssignRole = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/announcements", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: roleEmail,
        role: roleType,
        assignedCollegeName: roleCollege || undefined,
      }),
    });
    const json = (await res.json().catch(() => ({}))) as { error?: string };
    if (!res.ok) {
      pushToast(json.error ?? "Unable to assign role.", "error");
      return;
    }
    setRoleEmail("");
    setRoleCollege("");
    pushToast("Coordinator role assigned.", "success");
  };

  return (
    <div className="space-y-8">
      {/* KPI Metrics */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <Card accentVar="var(--magenta)" className="p-5">
          <p className="font-[family-name:var(--font-mono)] text-xs font-bold text-[var(--text-muted)] uppercase">
            Participants
          </p>
          <p className="mt-2 font-[family-name:var(--font-display)] text-3xl font-extrabold text-[var(--text)]">
            {metrics.participants}
          </p>
        </Card>
        <Card accentVar="var(--blue)" className="p-5">
          <p className="font-[family-name:var(--font-mono)] text-xs font-bold text-[var(--text-muted)] uppercase">
            Registrations
          </p>
          <p className="mt-2 font-[family-name:var(--font-display)] text-3xl font-extrabold text-[var(--text)]">
            {metrics.registrations}
          </p>
        </Card>
        <Card accentVar="var(--purple)" className="p-5">
          <p className="font-[family-name:var(--font-mono)] text-xs font-bold text-[var(--text-muted)] uppercase">
            Colleges
          </p>
          <p className="mt-2 font-[family-name:var(--font-display)] text-3xl font-extrabold text-[var(--text)]">
            {metrics.colleges}
          </p>
        </Card>
        <Card accentVar="var(--teal)" className="p-5">
          <p className="font-[family-name:var(--font-mono)] text-xs font-bold text-[var(--text-muted)] uppercase">
            Check-Ins
          </p>
          <p className="mt-2 font-[family-name:var(--font-display)] text-3xl font-extrabold text-[var(--text)]">
            {metrics.attendance}
          </p>
        </Card>
        <Card accentVar="var(--gold)" className="p-5">
          <p className="font-[family-name:var(--font-mono)] text-xs font-bold text-[var(--text-muted)] uppercase">
            Results Live
          </p>
          <p className="mt-2 font-[family-name:var(--font-display)] text-3xl font-extrabold text-[var(--text)]">
            {metrics.publishedResults}
          </p>
        </Card>
      </div>

      <div className="flex flex-wrap gap-3">
        <Link
          href="/admin/scanner"
          className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius-pill)] bg-[var(--magenta)] px-5 py-2 text-sm font-bold text-[var(--night)]"
        >
          <QrCode className="h-4 w-4" aria-hidden="true" />
          <span>Open Event QR Check-In Scanner</span>
        </Link>
        <Link
          href="/lookup"
          className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius-pill)] border border-[var(--border-strong)]/20 px-5 py-2 text-sm font-bold text-[var(--text)]"
        >
          <Search className="h-4 w-4" aria-hidden="true" />
          <span>Participant Lookup</span>
        </Link>
      </div>

      <Tabs
        ariaLabel="Admin Management Modules"
        items={[
          {
            id: "participants",
            label: "Participants",
            content: (
              <Card className="space-y-4 p-6">
                <div className="flex flex-wrap items-end justify-between gap-3">
                  <div className="flex flex-wrap gap-3">
                    <Input
                      label="Search participants"
                      placeholder="ID, name, mobile, or college…"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                    />
                    <label className="block">
                      <span className="mb-1.5 block text-xs font-bold text-[var(--text-muted)] uppercase">
                        College
                      </span>
                      <select
                        value={collegeFilter}
                        onChange={(e) => setCollegeFilter(e.target.value)}
                        className="min-h-11 rounded-[var(--radius-md)] border border-[var(--border-strong)]/20 bg-[var(--bg)] px-3 py-2 text-sm font-semibold"
                      >
                        <option value="all">All Colleges</option>
                        {colleges.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="block">
                      <span className="mb-1.5 block text-xs font-bold text-[var(--text-muted)] uppercase">
                        Event
                      </span>
                      <select
                        value={eventFilter}
                        onChange={(e) => setEventFilter(e.target.value)}
                        className="min-h-11 rounded-[var(--radius-md)] border border-[var(--border-strong)]/20 bg-[var(--bg)] px-3 py-2 text-sm font-semibold"
                      >
                        <option value="all">All Events</option>
                        {events.map((ev) => (
                          <option key={ev.slug} value={ev.slug}>
                            {ev.title}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                  <a
                    href="/api/admin/exports/report?scope=participants&format=csv"
                    className="inline-flex min-h-10 items-center gap-1.5 rounded-[var(--radius-pill)] bg-[var(--blue)] px-4 py-1.5 text-xs font-bold text-white"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Export Audit-Logged CSV</span>
                  </a>
                </div>

                {filteredParticipants.length === 0 ? (
                  <p className="text-sm text-[var(--text-muted)]">
                    No participant records match your filter.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead>
                        <tr className="border-b border-[var(--border-strong)]/15 text-xs font-bold text-[var(--text-muted)] uppercase">
                          <th className="py-2 pr-4">Participant ID</th>
                          <th className="py-2 pr-4">Name &amp; Mobile</th>
                          <th className="py-2 pr-4">College</th>
                          <th className="py-2 pr-4">Payment</th>
                          <th className="py-2 pr-4">Events</th>
                          <th className="py-2">Admin ID Card</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--ivory)]/10">
                        {filteredParticipants.slice(0, 50).map((p) => (
                          <tr key={p.participantCode}>
                            <td className="py-2.5 pr-4 font-[family-name:var(--font-mono)] font-bold text-[var(--magenta-text)]">
                              {p.participantCode}
                            </td>
                            <td className="py-2.5 pr-4">
                              <p className="font-semibold">{p.fullName}</p>
                              <p className="font-mono text-xs text-[var(--text-muted)]">{p.phone}</p>
                            </td>
                            <td className="py-2.5 pr-4 text-[var(--text-muted)]">{p.collegeName}</td>
                            <td className="py-2.5 pr-4">
                              <select
                                aria-label={`Payment status for ${p.fullName}`}
                                value={p.status}
                                onChange={(e) =>
                                  void handleUpdatePaymentStatus(p.id, e.target.value)
                                }
                                className="min-h-8 rounded-[var(--radius-sm)] border border-[var(--border-strong)]/20 bg-[var(--bg)] px-2 py-1 text-xs font-bold"
                              >
                                <option value="pending">pending</option>
                                <option value="paid">paid</option>
                                <option value="verified">verified</option>
                                <option value="failed">failed</option>
                                <option value="refunded">refunded</option>
                              </select>
                            </td>
                            <td className="py-2.5 pr-4 text-xs">{p.events.join(", ")}</td>
                            <td className="py-2.5">
                              <div className="flex gap-1.5">
                                <a
                                  href={`/api/admin/exports/card?participantId=${encodeURIComponent(p.participantCode)}&format=pdf`}
                                  className="rounded border border-[var(--border-strong)]/20 px-2 py-1 text-xs font-bold text-[var(--blue-text)] hover:bg-[var(--bg-alt)]"
                                >
                                  PDF
                                </a>
                                <a
                                  href={`/api/admin/exports/card?participantId=${encodeURIComponent(p.participantCode)}&format=png`}
                                  className="rounded border border-[var(--border-strong)]/20 px-2 py-1 text-xs font-bold text-[var(--text)] hover:bg-[var(--bg-alt)]"
                                >
                                  PNG
                                </a>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </Card>
            ),
          },
          {
            id: "events",
            label: "Events & Live Status",
            content: (
              <Card className="space-y-4 p-6">
                <div className="flex items-center gap-2 text-[var(--blue-text)]">
                  <Sliders className="h-4 w-4" aria-hidden="true" />
                  <h2 className="font-[family-name:var(--font-display)] text-lg font-extrabold text-[var(--text)]">
                    Live Event &amp; Registration Status Control
                  </h2>
                </div>
                <div className="space-y-2">
                  {eventRows.map((ev) => (
                    <div
                      key={ev.slug}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-md)] border border-[var(--border-strong)]/10 bg-[var(--bg-alt)] px-4 py-3 text-sm"
                    >
                      <div>
                        <p className="font-bold text-[var(--text)]">{ev.title}</p>
                        <p className="text-xs text-[var(--text-muted)]">
                          Day {ev.day} · {ev.timeDisplay} · {ev.venueName}
                        </p>
                      </div>
                      <select
                        aria-label={`Status for ${ev.title}`}
                        value={ev.eventStatus}
                        onChange={(e) =>
                          void handleStatusChange(ev.slug, e.target.value as EventLifecycleStatus)
                        }
                        className="min-h-10 rounded-[var(--radius-md)] border border-[var(--border-strong)]/20 bg-[var(--bg)] px-3 py-1.5 text-xs font-bold"
                      >
                        {(Object.keys(EVENT_STATUS_LABELS) as EventLifecycleStatus[]).map((st) => (
                          <option key={st} value={st}>
                            {EVENT_STATUS_LABELS[st]}
                          </option>
                        ))}
                      </select>
                    </div>
                  ))}
                </div>
              </Card>
            ),
          },
          {
            id: "results",
            label: "Results",
            content: (
              <div className="grid gap-6 md:grid-cols-2">
                <Card className="p-6">
                  <div className="flex items-center gap-2 text-[var(--gold)]">
                    <Trophy className="h-5 w-5" aria-hidden="true" />
                    <h2 className="font-[family-name:var(--font-display)] text-lg font-extrabold text-[var(--text)]">
                      Publish Competition Result
                    </h2>
                  </div>
                  <form onSubmit={handlePublishResult} className="mt-4 space-y-3">
                    <label className="block">
                      <span className="mb-1 block text-xs font-bold text-[var(--text-muted)] uppercase">
                        Event
                      </span>
                      <select
                        value={resEventSlug}
                        onChange={(e) => setResEventSlug(e.target.value)}
                        className="min-h-11 w-full rounded-[var(--radius-md)] border border-[var(--border-strong)]/20 bg-[var(--bg)] px-3 py-2 text-sm font-semibold"
                      >
                        {events.map((ev) => (
                          <option key={ev.slug} value={ev.slug}>
                            {ev.title}
                          </option>
                        ))}
                      </select>
                    </label>
                    <Input
                      label="Winner / Team Name"
                      required
                      value={resWinnerName}
                      onChange={(e) => setResWinnerName(e.target.value)}
                    />
                    <Input
                      label="College Name"
                      value={resCollege}
                      onChange={(e) => setResCollege(e.target.value)}
                    />
                    <div className="grid grid-cols-2 gap-3">
                      <Input
                        label="Position (1–4)"
                        type="number"
                        min={1}
                        max={4}
                        value={String(resPosition)}
                        onChange={(e) => {
                          const pos = Math.max(1, Number(e.target.value) || 1);
                          setResPosition(pos);
                          const match = tiers.find((t) => t.position === (pos <= 3 ? pos : 4));
                          if (match) setResPoints(match.points);
                        }}
                      />
                      <Input
                        label="Points"
                        type="number"
                        min={0}
                        value={String(resPoints)}
                        onChange={(e) => setResPoints(Number(e.target.value) || 0)}
                      />
                    </div>
                    <label className="flex items-center gap-2 text-xs font-semibold text-[var(--text)]">
                      <input
                        type="checkbox"
                        checked={resPublishNow}
                        onChange={(e) => setResPublishNow(e.target.checked)}
                      />
                      <span>Publish immediately &amp; credit points_ledger (uncheck for Draft)</span>
                    </label>
                    <button
                      type="submit"
                      className="inline-flex min-h-11 w-full items-center justify-center rounded-[var(--radius-pill)] bg-[var(--blue)] px-5 py-2 text-sm font-bold text-white"
                    >
                      {resPublishNow ? "Save & Publish Result" : "Save Result Draft"}
                    </button>
                  </form>

                  <form onSubmit={handleSavePointsConfig} className="mt-6 space-y-3 border-t border-[var(--border-strong)]/10 pt-5">
                    <h3 className="font-[family-name:var(--font-display)] text-sm font-extrabold text-[var(--text)] uppercase">
                      Editable Points Config (`points_config`)
                    </h3>
                    <div className="grid grid-cols-2 gap-2.5">
                      {tiers.map((tier, idx) => (
                        <Input
                          key={tier.position}
                          label={tier.label}
                          type="number"
                          min={0}
                          value={String(tier.points)}
                          onChange={(e) => {
                            const val = Math.max(0, Number(e.target.value) || 0);
                            setTiers((prev) =>
                              prev.map((t, i) => (i === idx ? { ...t, points: val } : t))
                            );
                          }}
                        />
                      ))}
                    </div>
                    <button
                      type="submit"
                      disabled={savingTiers}
                      className="inline-flex min-h-10 items-center rounded-[var(--radius-pill)] border border-[var(--border-strong)]/20 bg-[var(--bg-alt)] px-4 py-1.5 text-xs font-bold text-[var(--text)] disabled:opacity-50"
                    >
                      {savingTiers ? "Saving…" : "Update Points Tiers"}
                    </button>
                  </form>
                </Card>

                <Card className="p-6">
                  <h2 className="font-[family-name:var(--font-display)] text-lg font-extrabold text-[var(--text)]">
                    Recorded Results ({resultRows.length})
                  </h2>
                  {resultRows.length === 0 ? (
                    <p className="mt-3 text-sm text-[var(--text-muted)]">No results entered yet.</p>
                  ) : (
                    <ul className="mt-3 space-y-2 text-sm">
                      {resultRows.map((r) => (
                        <li
                          key={r.id}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-sm)] bg-[var(--bg-alt)] px-3 py-2"
                        >
                          <div>
                            <p className="font-bold">
                              #{r.position} · {r.participantOrTeam} ({r.points} pts)
                            </p>
                            <p className="text-xs text-[var(--text-muted)]">
                              {r.eventSlug} {r.college ? `· ${r.college}` : ""}
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            <Badge tone={r.published ? "teal" : "gold"}>
                              {r.published ? "Published" : "Draft"}
                            </Badge>
                            {isSuperAdmin ? (
                              <button
                                type="button"
                                onClick={() => handleToggleResultPublish(r.id, !r.published)}
                                className="rounded-[var(--radius-pill)] border border-[var(--border-strong)]/20 bg-[var(--surface-card)] px-2.5 py-1 text-xs font-bold text-[var(--text)]"
                              >
                                {r.published ? "Unpublish" : "Publish"}
                              </button>
                            ) : null}
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </Card>
              </div>
            ),
          },
          {
            id: "announcements",
            label: "Announcements & Roles",
            content: (
              <div className="grid gap-6 md:grid-cols-2">
                <Card className="p-6">
                  <div className="flex items-center gap-2 text-[var(--magenta-text)]">
                    <Megaphone className="h-5 w-5" aria-hidden="true" />
                    <h2 className="font-[family-name:var(--font-display)] text-lg font-extrabold text-[var(--text)]">
                      Publish Festival Announcement
                    </h2>
                  </div>
                  <form onSubmit={handleCreateAnnouncement} className="mt-4 space-y-3">
                    <Input
                      label="Title"
                      required
                      value={annTitle}
                      onChange={(e) => setAnnTitle(e.target.value)}
                    />
                    <Input
                      label="Message"
                      required
                      value={annBody}
                      onChange={(e) => setAnnBody(e.target.value)}
                    />
                    <label className="block">
                      <span className="mb-1 block text-xs font-bold text-[var(--text-muted)] uppercase">
                        Audience
                      </span>
                      <select
                        value={annAudience}
                        onChange={(e) =>
                          setAnnAudience(
                            e.target.value as "all" | "college" | "event" | "coordinators"
                          )
                        }
                        className="min-h-11 w-full rounded-[var(--radius-md)] border border-[var(--border-strong)]/20 bg-[var(--bg)] px-3 py-2 text-sm font-semibold"
                      >
                        <option value="all">All Participants</option>
                        <option value="college">Selected College</option>
                        <option value="event">Specific Event Participants</option>
                        <option value="coordinators">Event Coordinators</option>
                      </select>
                    </label>
                    <button
                      type="submit"
                      className="inline-flex min-h-11 w-full items-center justify-center rounded-[var(--radius-pill)] bg-[var(--magenta)] px-5 py-2 text-sm font-bold text-[var(--night)]"
                    >
                      Publish Notice
                    </button>
                  </form>
                </Card>

                <Card className="p-6">
                  <div className="flex items-center gap-2 text-[var(--blue-text)]">
                    <Users className="h-5 w-5" aria-hidden="true" />
                    <h2 className="font-[family-name:var(--font-display)] text-lg font-extrabold text-[var(--text)]">
                      Role Access Assignment
                    </h2>
                  </div>
                  {isSuperAdmin ? (
                    <form onSubmit={handleAssignRole} className="mt-4 space-y-3">
                      <Input
                        label="Coordinator Email"
                        type="email"
                        required
                        value={roleEmail}
                        onChange={(e) => setRoleEmail(e.target.value)}
                      />
                      <label className="block">
                        <span className="mb-1 block text-xs font-bold text-[var(--text-muted)] uppercase">
                          Role Level
                        </span>
                        <select
                          value={roleType}
                          onChange={(e) => setRoleType(e.target.value)}
                          className="min-h-11 w-full rounded-[var(--radius-md)] border border-[var(--border-strong)]/20 bg-[var(--bg)] px-3 py-2 text-sm font-semibold"
                        >
                          <option value="festival_admin">Festival Admin</option>
                          <option value="event_coordinator">Event Coordinator</option>
                          <option value="registration_desk">Registration Desk</option>
                          <option value="college_coordinator">College Coordinator</option>
                          <option value="super_admin">Super Admin</option>
                        </select>
                      </label>
                      <Input
                        label="Assigned College Name (for College Coordinator)"
                        value={roleCollege}
                        onChange={(e) => setRoleCollege(e.target.value)}
                      />
                      <button
                        type="submit"
                        className="inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-[var(--radius-pill)] bg-[var(--blue)] px-5 py-2 text-sm font-bold text-white"
                      >
                        <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                        <span>Grant Role</span>
                      </button>
                    </form>
                  ) : (
                    <p className="mt-3 text-sm text-[var(--text-muted)]">
                      Only Super Admin accounts can grant or modify committee role assignments.
                    </p>
                  )}
                </Card>
              </div>
            ),
          },
          {
            id: "legacy-reconciliation",
            label: "Legacy Import & Reconciliation",
            content: <AdminP2OperationsPanel />,
          },
          {
            id: "colleges-reports-audit",
            label: "Colleges, Reports & Audit",
            content: (
              <AdminP3OperationsPanel
                colleges={collegeRows}
                auditEntries={auditEntries}
                perEventCounts={perEventCounts}
                paymentStats={paymentStats}
              />
            ),
          },
        ]}
      />
    </div>
  );
}
