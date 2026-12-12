"use client";

import { useEffect, useState } from "react";
import { ShieldCheck } from "lucide-react";
import { Badge, Card, useToast } from "@/components/ui";

interface DeletionRow {
  id: number;
  participantId: number | null;
  publicId: string;
  reason: string | null;
  status: string;
  requestedAtIst: string;
  resolvedAtIst: string | null;
  notes: string | null;
}

export function AdminPrivacyQueueCard() {
  const { pushToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [retentionDays, setRetentionDays] = useState(90);
  const [cutoffIst, setCutoffIst] = useState<string>("TBA");
  const [requests, setRequests] = useState<DeletionRow[]>([]);
  const [busyId, setBusyId] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch("/api/admin/privacy");
        if (!res.ok || !active) return;
        const json = (await res.json()) as {
          retentionDays?: number;
          retentionCutoffIst?: string;
          requests?: DeletionRow[];
        };
        if (!active) return;
        if (json.retentionDays) setRetentionDays(json.retentionDays);
        if (json.retentionCutoffIst) setCutoffIst(json.retentionCutoffIst);
        if (Array.isArray(json.requests)) setRequests(json.requests);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const act = async (requestId: number, action: "approve" | "reject" | "purge") => {
    setBusyId(requestId);
    try {
      const res = await fetch("/api/admin/privacy", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ requestId, action }),
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string; status?: string };
      if (!res.ok) {
        pushToast(json.error ?? "Failed to update deletion request.", "error");
        return;
      }
      setRequests((prev) =>
        prev.map((r) => (r.id === requestId ? { ...r, status: json.status ?? action } : r))
      );
      pushToast(`DPDP request #${requestId} marked ${json.status}.`, "success");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <Card className="space-y-4 p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-[var(--aqua)]">
          <ShieldCheck className="h-5 w-5" aria-hidden="true" />
          <h2 className="font-[family-name:var(--font-display)] text-lg font-extrabold text-[var(--text)]">
            DPDP Act 2023 Retention &amp; Deletion Queue
          </h2>
        </div>
        <Badge tone="ink">
          Retention: {retentionDays} days · Scheduled purge after {cutoffIst}
        </Badge>
      </div>

      {loading ? (
        <p className="text-xs text-[var(--text-muted)]">Loading DPDP deletion queue…</p>
      ) : requests.length === 0 ? (
        <p className="text-sm text-[var(--text-muted)]">
          No participant erasure requests queued yet. Post-fest purge window opens automatically{" "}
          {retentionDays} days after 24 January 2027.
        </p>
      ) : (
        <ul className="space-y-2">
          {requests.map((row) => (
            <li
              key={row.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-sm)] border border-[var(--border-strong)]/15 bg-[var(--bg-alt)] p-3 text-xs"
            >
              <div>
                <p className="font-mono font-bold text-[var(--ivory)]">
                  #{row.id} · {row.publicId} ·{" "}
                  <span className="uppercase text-[var(--aqua)]">{row.status}</span>
                </p>
                <p className="mt-0.5 text-[var(--text-muted)]">
                  Requested {row.requestedAtIst} · {row.reason || "Self-serve DPDP request"}
                </p>
              </div>
              {row.status === "pending" || row.status === "approved" ? (
                <div className="flex flex-wrap gap-2">
                  {row.status === "pending" ? (
                    <button
                      type="button"
                      disabled={busyId === row.id}
                      onClick={() => act(row.id, "approve")}
                      className="rounded-[var(--radius-pill)] border border-[var(--border-strong)]/30 bg-[var(--raised)] px-3 py-1 font-bold text-[var(--ivory)]"
                    >
                      Approve
                    </button>
                  ) : null}
                  <button
                    type="button"
                    disabled={busyId === row.id}
                    onClick={() => act(row.id, "purge")}
                    className="rounded-[var(--radius-pill)] bg-[var(--red)] px-3 py-1 font-bold text-[var(--night)]"
                  >
                    Redact PII Now
                  </button>
                  <button
                    type="button"
                    disabled={busyId === row.id}
                    onClick={() => act(row.id, "reject")}
                    className="rounded-[var(--radius-pill)] border border-[var(--border-strong)]/30 px-3 py-1 font-bold text-[var(--text-muted)]"
                  >
                    Reject
                  </button>
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
