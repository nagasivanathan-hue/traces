"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Download,
  Megaphone,
  Plus,
  QrCode,
  Search,
  ShieldCheck,
  Sliders,
  Trash2,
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
import { siteConfig } from "@/config/site";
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
  participationBySlug?: Record<string, string>;
}

export interface AdminEventSummary {
  slug: string;
  categorySlug: string;
  title: string;
  day: number;
  timeDisplay: string;
  venueName: string;
  registrationStatus: string;
  eventStatus: string;
  registrationOpen: boolean;
  isPublished: boolean;
  maxParticipants: number | null;
  prizeFirst?: number | null;
  prizeSecond?: number | null;
  prizeThird?: number | null;
  prizeNotes?: string | null;
  registrationClosesAt?: string | null;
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
  const [selectedEventByParticipant, setSelectedEventByParticipant] = useState<
    Record<number, string>
  >({});
  const [eventRows, setEventRows] = useState(events);
  const [resultRows, setResultRows] = useState(initialResults);

  // Add/Edit Event state
  const [newEvSlug, setNewEvSlug] = useState("");
  const [newEvCategory, setNewEvCategory] = useState<string>(
    siteConfig.categories[0]?.slug ?? "music-dance"
  );
  const [newEvTitle, setNewEvTitle] = useState("");
  const [newEvDesc, setNewEvDesc] = useState("");
  const [newEvDay, setNewEvDay] = useState<1 | 2>(1);
  const [newEvVenue, setNewEvVenue] = useState("");
  const [newEvTime, setNewEvTime] = useState("");
  const [newEvMax, setNewEvMax] = useState("");
  const [newEvPublish, setNewEvPublish] = useState(false);

  const [editingSlug, setEditingSlug] = useState<string | null>(null);
  const [editVenue, setEditVenue] = useState("");
  const [editTime, setEditTime] = useState("");
  const [editMax, setEditMax] = useState("");
  const [editPrizeFirst, setEditPrizeFirst] = useState("");
  const [editPrizeSecond, setEditPrizeSecond] = useState("");
  const [editPrizeThird, setEditPrizeThird] = useState("");
  const [editPrizeNotes, setEditPrizeNotes] = useState("");
  const [editClosesAt, setEditClosesAt] = useState("");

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

  const handleUpdateParticipationStatus = async (
    participantId: number,
    eventSlug: string,
    participationStatus: string
  ) => {
    if (!eventSlug) {
      pushToast("Select an event first.", "warning");
      return;
    }
    const res = await fetch("/api/admin/participants", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ participantId, eventSlug, participationStatus }),
    });
    const json = (await res.json().catch(() => ({}))) as { error?: string };
    if (!res.ok) {
      pushToast(json.error ?? "Failed to update participation status.", "error");
      return;
    }
    setParticipantRows((prev) =>
      prev.map((p) =>
        p.id === participantId
          ? {
              ...p,
              participationBySlug: {
                ...(p.participationBySlug ?? {}),
                [eventSlug]: participationStatus,
              },
            }
          : p
      )
    );
    pushToast(`Updated ${eventSlug} status to ${participationStatus}.`, "success");
  };

  const handleCreateEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    const maxP = newEvMax.trim() ? Number(newEvMax.trim()) : null;
    const res = await fetch("/api/admin/events", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        slug: newEvSlug.trim(),
        categorySlug: newEvCategory,
        title: newEvTitle.trim(),
        description: newEvDesc.trim(),
        day: newEvDay,
        venueName: newEvVenue.trim() || undefined,
        timeDisplay: newEvTime.trim() || undefined,
        maxParticipants: maxP && maxP > 0 ? maxP : null,
        isPublished: newEvPublish,
      }),
    });
    const json = (await res.json().catch(() => ({}))) as { error?: string };
    if (!res.ok) {
      pushToast(json.error ?? "Unable to create event.", "error");
      return;
    }
    setEventRows((prev) => [
      ...prev,
      {
        slug: newEvSlug.trim(),
        categorySlug: newEvCategory,
        title: newEvTitle.trim(),
        day: newEvDay,
        venueName: newEvVenue.trim() || "TCE Campus",
        timeDisplay: newEvTime.trim() || "TBA",
        registrationStatus: newEvPublish ? "registration_open" : "upcoming",
        eventStatus: "upcoming",
        registrationOpen: newEvPublish,
        isPublished: newEvPublish,
        maxParticipants: maxP && maxP > 0 ? maxP : null,
      },
    ]);
    setNewEvSlug("");
    setNewEvTitle("");
    setNewEvDesc("");
    setNewEvVenue("");
    setNewEvTime("");
    setNewEvMax("");
    setNewEvPublish(false);
    pushToast(
      newEvPublish ? "Event created and published." : "Event staged in Draft queue.",
      "success"
    );
  };

  const handlePatchEventFields = async (
    slug: string,
    patch: Partial<{
      venueName: string;
      timeDisplay: string;
      registrationOpen: boolean;
      isPublished: boolean;
      maxParticipants: number | null;
      prizeFirst: number | null;
      prizeSecond: number | null;
      prizeThird: number | null;
      prizeNotes: string | null;
      registrationClosesAt: string | null;
    }>
  ) => {
    const res = await fetch("/api/admin/events", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ slug, ...patch }),
    });
    const json = (await res.json().catch(() => ({}))) as { error?: string };
    if (!res.ok) {
      pushToast(json.error ?? "Failed to update event.", "error");
      return;
    }
    setEventRows((prev) =>
      prev.map((ev) => (ev.slug === slug ? { ...ev, ...patch } : ev))
    );
    setEditingSlug(null);
    pushToast(`Saved updates for ${slug}.`, "success");
  };

  const handleDeleteEvent = async (slug: string) => {
    const res = await fetch(`/api/admin/events?slug=${encodeURIComponent(slug)}`, {
      method: "DELETE",
    });
    const json = (await res.json().catch(() => ({}))) as { error?: string };
    if (!res.ok) {
      pushToast(json.error ?? "Unable to delete event.", "error");
      return;
    }
    setEventRows((prev) => prev.filter((ev) => ev.slug !== slug));
    pushToast(`Deleted event ${slug}.`, "success");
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
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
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
            Events
          </p>
          <p className="mt-2 font-[family-name:var(--font-display)] text-3xl font-extrabold text-[var(--text)]">
            {metrics.events}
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
                  <div className="flex flex-wrap gap-2">
                    <a
                      href="/api/admin/id-delivery"
                      className="inline-flex min-h-10 items-center gap-1.5 rounded-[var(--radius-pill)] border border-[var(--border-strong)]/25 bg-[var(--surface)] px-4 py-1.5 text-xs font-bold text-[var(--text)] hover:bg-[var(--raised)]"
                    >
                      <Download className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>ID Delivery List (CSV)</span>
                    </a>
                    <a
                      href="/api/admin/exports/report?scope=participants&format=csv"
                      className="inline-flex min-h-10 items-center gap-1.5 rounded-[var(--radius-pill)] bg-[var(--blue)] px-4 py-1.5 text-xs font-bold text-[var(--cream)]"
                    >
                      <Download className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Export Audit-Logged CSV</span>
                    </a>
                  </div>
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
                          <th className="py-2 pr-4">Participation / Check-In</th>
                          <th className="py-2">Admin ID Card</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--ivory)]/10">
                        {filteredParticipants.slice(0, 50).map((p) => {
                          const targetSlug =
                            selectedEventByParticipant[p.id] ?? p.eventSlugs[0] ?? eventRows[0]?.slug ?? "";
                          const curPartStatus =
                            (targetSlug ? p.participationBySlug?.[targetSlug] : undefined) ?? "registered";
                          return (
                          <tr key={p.participantCode}>
                            <td className="py-2.5 pr-4 font-[family-name:var(--font-mono)] font-bold text-[var(--magenta-text)]">
                              <p>{p.participantCode}</p>
                              <p className="text-[10px] font-normal text-[var(--text-muted)] uppercase">
                                {p.entitlement === "all_events" ? "Legacy all_events" : "Tiered"}
                              </p>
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
                            <td className="py-2.5 pr-4 text-xs">
                              <p className="mb-1 text-[var(--text-muted)]">
                                {p.events.join(", ") || "No events selected"}
                              </p>
                              {(p.eventSlugs.length > 0 || p.entitlement === "all_events") && eventRows.length > 0 ? (
                                <div className="flex flex-wrap gap-1.5">
                                  <select
                                    aria-label={`Select event for ${p.fullName}`}
                                    value={targetSlug}
                                    onChange={(e) =>
                                      setSelectedEventByParticipant((prev) => ({
                                        ...prev,
                                        [p.id]: e.target.value,
                                      }))
                                    }
                                    className="max-w-36 rounded-[var(--radius-sm)] border border-[var(--border-strong)]/20 bg-[var(--bg)] px-1.5 py-1 text-[11px]"
                                  >
                                    {(p.eventSlugs.length > 0
                                      ? eventRows.filter((ev) => p.eventSlugs.includes(ev.slug))
                                      : eventRows
                                    ).map((ev) => (
                                      <option key={ev.slug} value={ev.slug}>
                                        {ev.title}
                                      </option>
                                    ))}
                                  </select>
                                  <select
                                    aria-label={`Participation status for ${p.fullName}`}
                                    value={curPartStatus}
                                    onChange={(e) =>
                                      void handleUpdateParticipationStatus(
                                        p.id,
                                        targetSlug,
                                        e.target.value
                                      )
                                    }
                                    className="rounded-[var(--radius-sm)] border border-[var(--border-strong)]/20 bg-[var(--bg)] px-1.5 py-1 text-[11px] font-bold"
                                  >
                                    <option value="registered">registered</option>
                                    <option value="checked_in">checked_in</option>
                                    <option value="participated">participated</option>
                                    <option value="completed">completed</option>
                                    <option value="absent">absent</option>
                                    <option value="disqualified">disqualified</option>
                                  </select>
                                </div>
                              ) : null}
                            </td>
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
                          );
                        })}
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
              <div className="space-y-6">
                {isSuperAdmin ? (
                  <Card accentVar="var(--teal)" className="space-y-4 p-6">
                    <div className="flex items-center gap-2 text-[var(--aqua)]">
                      <Plus className="h-4 w-4" aria-hidden="true" />
                      <h2 className="font-[family-name:var(--font-display)] text-lg font-extrabold text-[var(--text)]">
                        Add New Competition / Draft Event
                      </h2>
                    </div>
                    <form onSubmit={handleCreateEvent} className="grid gap-3 sm:grid-cols-3">
                      <Input
                        label="Slug"
                        placeholder="acoustic-jam"
                        required
                        value={newEvSlug}
                        onChange={(e) => setNewEvSlug(e.target.value)}
                      />
                      <Input
                        label="Title"
                        placeholder="Acoustic Jam"
                        required
                        value={newEvTitle}
                        onChange={(e) => setNewEvTitle(e.target.value)}
                      />
                      <label className="block">
                        <span className="mb-1.5 block text-xs font-bold text-[var(--text-muted)] uppercase">
                          Cluster
                        </span>
                        <select
                          value={newEvCategory}
                          onChange={(e) => setNewEvCategory(e.target.value)}
                          className="min-h-11 w-full rounded-[var(--radius-md)] border border-[var(--border-strong)]/20 bg-[var(--bg)] px-3 py-2 text-sm font-semibold"
                        >
                          {siteConfig.categories.map((cat) => (
                            <option key={cat.id} value={cat.slug}>
                              {cat.name}
                            </option>
                          ))}
                        </select>
                      </label>
                      <Input
                        label="Venue"
                        placeholder="Main Auditorium"
                        value={newEvVenue}
                        onChange={(e) => setNewEvVenue(e.target.value)}
                      />
                      <Input
                        label="Time Slot"
                        placeholder="10:00 AM – 12:30 PM"
                        value={newEvTime}
                        onChange={(e) => setNewEvTime(e.target.value)}
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <label className="block">
                          <span className="mb-1.5 block text-xs font-bold text-[var(--text-muted)] uppercase">
                            Day
                          </span>
                          <select
                            value={newEvDay}
                            onChange={(e) => setNewEvDay(Number(e.target.value) === 2 ? 2 : 1)}
                            className="min-h-11 w-full rounded-[var(--radius-md)] border border-[var(--border-strong)]/20 bg-[var(--bg)] px-2 text-sm font-semibold"
                          >
                            <option value={1}>Day 1</option>
                            <option value={2}>Day 2</option>
                          </select>
                        </label>
                        <Input
                          label="Max Cap"
                          type="number"
                          min={1}
                          placeholder="Unlim"
                          value={newEvMax}
                          onChange={(e) => setNewEvMax(e.target.value)}
                        />
                      </div>
                      <div className="sm:col-span-3">
                        <Input
                          label="Description"
                          placeholder="Short rulebook summary…"
                          required
                          value={newEvDesc}
                          onChange={(e) => setNewEvDesc(e.target.value)}
                        />
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-3 sm:col-span-3">
                        <label className="flex items-center gap-2 text-xs font-semibold text-[var(--text)]">
                          <input
                            type="checkbox"
                            checked={newEvPublish}
                            onChange={(e) => setNewEvPublish(e.target.checked)}
                          />
                          <span>Publish immediately (uncheck to hold in Draft queue)</span>
                        </label>
                        <button
                          type="submit"
                          className="inline-flex min-h-10 items-center gap-1.5 rounded-[var(--radius-pill)] bg-[var(--blue)] px-5 py-2 text-xs font-bold text-[var(--cream)]"
                        >
                          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Create Event</span>
                        </button>
                      </div>
                    </form>
                  </Card>
                ) : null}

                <Card className="space-y-4 p-6">
                  <div className="flex items-center gap-2 text-[var(--blue-text)]">
                    <Sliders className="h-4 w-4" aria-hidden="true" />
                    <h2 className="font-[family-name:var(--font-display)] text-lg font-extrabold text-[var(--text)]">
                      Live Event Management ({eventRows.length}) — Automatically Syncs Events, Schedule &amp; Explore
                    </h2>
                  </div>
                  <div className="space-y-3">
                    {eventRows.map((ev) => {
                      const isEditing = editingSlug === ev.slug;
                      return (
                        <div
                          key={ev.slug}
                          className="space-y-2 rounded-[var(--radius-md)] border border-[var(--border-strong)]/10 bg-[var(--bg-alt)] px-4 py-3 text-sm"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-3">
                            <div>
                              <div className="flex flex-wrap items-center gap-2">
                                <p className="font-bold text-[var(--text)]">{ev.title}</p>
                                {!ev.isPublished ? <Badge tone="gold">DRAFT</Badge> : null}
                                <Badge tone={ev.registrationOpen ? "teal" : "crimson"}>
                                  {ev.registrationOpen ? "Reg Open" : "Reg Closed"}
                                </Badge>
                              </div>
                              <p className="text-xs text-[var(--text-muted)]">
                                Day {ev.day} · {ev.timeDisplay} · {ev.venueName}
                                {ev.maxParticipants ? ` · Cap ${ev.maxParticipants}` : ""}
                              </p>
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                onClick={() =>
                                  void handlePatchEventFields(ev.slug, {
                                    registrationOpen: !ev.registrationOpen,
                                  })
                                }
                                className="min-h-9 rounded-[var(--radius-pill)] border border-[var(--border-strong)]/25 bg-[var(--bg)] px-3 py-1 text-xs font-bold text-[var(--text)]"
                              >
                                {ev.registrationOpen ? "Close Reg" : "Open Reg"}
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  void handlePatchEventFields(ev.slug, {
                                    isPublished: !ev.isPublished,
                                  })
                                }
                                className="min-h-9 rounded-[var(--radius-pill)] border border-[var(--border-strong)]/25 bg-[var(--bg)] px-3 py-1 text-xs font-bold text-[var(--text)]"
                              >
                                {ev.isPublished ? "Unpublish" : "Publish Draft"}
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  if (isEditing) {
                                    setEditingSlug(null);
                                  } else {
                                    setEditingSlug(ev.slug);
                                    setEditVenue(ev.venueName);
                                    setEditTime(ev.timeDisplay);
                                    setEditMax(
                                      ev.maxParticipants != null ? String(ev.maxParticipants) : ""
                                    );
                                    setEditPrizeFirst(
                                      ev.prizeFirst != null ? String(ev.prizeFirst) : ""
                                    );
                                    setEditPrizeSecond(
                                      ev.prizeSecond != null ? String(ev.prizeSecond) : ""
                                    );
                                    setEditPrizeThird(
                                      ev.prizeThird != null ? String(ev.prizeThird) : ""
                                    );
                                    setEditPrizeNotes(ev.prizeNotes ?? "");
                                    setEditClosesAt(ev.registrationClosesAt ?? "");
                                  }
                                }}
                                className="min-h-9 rounded-[var(--radius-pill)] border border-[var(--border-strong)]/25 bg-[var(--bg)] px-3 py-1 text-xs font-bold text-[var(--blue-text)]"
                              >
                                {isEditing ? "Cancel" : "Edit Details & Prizes"}
                              </button>
                              <select
                                aria-label={`Status for ${ev.title}`}
                                value={ev.eventStatus}
                                onChange={(e) =>
                                  void handleStatusChange(
                                    ev.slug,
                                    e.target.value as EventLifecycleStatus
                                  )
                                }
                                className="min-h-9 rounded-[var(--radius-md)] border border-[var(--border-strong)]/20 bg-[var(--bg)] px-2.5 py-1 text-xs font-bold"
                              >
                                {(Object.keys(EVENT_STATUS_LABELS) as EventLifecycleStatus[]).map(
                                  (st) => (
                                    <option key={st} value={st}>
                                      {EVENT_STATUS_LABELS[st]}
                                    </option>
                                  )
                                )}
                              </select>
                              {isSuperAdmin ? (
                                <button
                                  type="button"
                                  aria-label={`Remove ${ev.title}`}
                                  onClick={() => void handleDeleteEvent(ev.slug)}
                                  className="inline-flex min-h-9 items-center justify-center rounded-[var(--radius-pill)] border border-[var(--crimson)]/40 px-2.5 py-1 text-xs font-bold text-[var(--red)]"
                                >
                                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                </button>
                              ) : null}
                            </div>
                          </div>

                          {isEditing ? (
                            <div className="grid gap-2 border-t border-[var(--border-strong)]/12 pt-3 sm:grid-cols-4">
                              <Input
                                label="Venue"
                                value={editVenue}
                                onChange={(e) => setEditVenue(e.target.value)}
                              />
                              <Input
                                label="Timing"
                                value={editTime}
                                onChange={(e) => setEditTime(e.target.value)}
                              />
                              <Input
                                label="Max Participants"
                                type="number"
                                min={1}
                                value={editMax}
                                onChange={(e) => setEditMax(e.target.value)}
                              />
                              <Input
                                label="Close Override (ISO)"
                                placeholder="2027-01-23T09:45:00+05:30"
                                value={editClosesAt}
                                onChange={(e) => setEditClosesAt(e.target.value)}
                              />
                              <Input
                                label="1st Prize (₹)"
                                type="number"
                                min={0}
                                value={editPrizeFirst}
                                onChange={(e) => setEditPrizeFirst(e.target.value)}
                              />
                              <Input
                                label="2nd Prize (₹)"
                                type="number"
                                min={0}
                                value={editPrizeSecond}
                                onChange={(e) => setEditPrizeSecond(e.target.value)}
                              />
                              <Input
                                label="3rd Prize (₹)"
                                type="number"
                                min={0}
                                value={editPrizeThird}
                                onChange={(e) => setEditPrizeThird(e.target.value)}
                              />
                              <Input
                                label="Prize Notes (Optional)"
                                value={editPrizeNotes}
                                onChange={(e) => setEditPrizeNotes(e.target.value)}
                              />
                              <div className="flex items-end sm:col-span-4">
                                <button
                                  type="button"
                                  onClick={() =>
                                    void handlePatchEventFields(ev.slug, {
                                      venueName: editVenue.trim(),
                                      timeDisplay: editTime.trim(),
                                      maxParticipants: editMax.trim()
                                        ? Number(editMax.trim())
                                        : null,
                                      prizeFirst: editPrizeFirst.trim()
                                        ? Number(editPrizeFirst.trim())
                                        : null,
                                      prizeSecond: editPrizeSecond.trim()
                                        ? Number(editPrizeSecond.trim())
                                        : null,
                                      prizeThird: editPrizeThird.trim()
                                        ? Number(editPrizeThird.trim())
                                        : null,
                                      prizeNotes: editPrizeNotes.trim() || null,
                                      registrationClosesAt: editClosesAt.trim() || null,
                                    })
                                  }
                                  className="min-h-11 rounded-[var(--radius-pill)] bg-[var(--blue)] px-6 py-2 text-xs font-bold text-[var(--cream)]"
                                >
                                  Save Changes
                                </button>
                              </div>
                            </div>
                          ) : null}
                        </div>
                      );
                    })}
                  </div>
                </Card>
              </div>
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
                      className="inline-flex min-h-11 w-full items-center justify-center rounded-[var(--radius-pill)] bg-[var(--blue)] px-5 py-2 text-sm font-bold text-[var(--cream)]"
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
                        className="inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-[var(--radius-pill)] bg-[var(--blue)] px-5 py-2 text-sm font-bold text-[var(--cream)]"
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
