"use client";

import { useState } from "react";
import { Download, RefreshCw, Upload } from "lucide-react";
import { Badge, Card, Input, useToast } from "@/components/ui";

interface DryRunPreview {
  headers: string[];
  totalRows: number;
  validNewCount: number;
  duplicateCsvCount: number;
  duplicateDbCount: number;
  invalidCount: number;
  rows: Array<{
    rowIndex: number;
    status: string;
    reason?: string;
    fullName: string;
    mobile: string | null;
    dob: string | null;
    collegeName: string;
    paymentStatus: string;
    eventSlugs: string[];
  }>;
}

interface CommitSummary {
  importedCount: number;
  skippedDuplicates: number;
  invalidCount: number;
  assigned: Array<{
    fullName: string;
    mobile: string;
    publicId: string;
    entitlement: string;
    paymentStatus: string;
  }>;
}

interface ReconciliationReport {
  summary: {
    totalOrders: number;
    totalPayments: number;
    gatewayConfigured: boolean;
    gatewayMode: string;
    gatewayChecked: boolean;
  };
  mismatches: {
    paidOrderWithoutPayment: Array<{ orderId: string; gatewayOrderId: string | null; amountPaise: number }>;
    amountMismatches: Array<{ orderId: string; orderPaise: number; paymentPaise: number; paymentId: number }>;
    expiredUnpaidHolds: Array<{ orderId: string; gatewayOrderId: string | null; expiresAt: string }>;
    gatewayMismatches: Array<{ gatewayOrderId: string; dbStatus: string; gatewayPaymentId: string; gatewayStatus: string; gatewayPaise: number }>;
  };
}

export function AdminP2OperationsPanel() {
  const { pushToast } = useToast();
  const [csvText, setCsvText] = useState("");
  const [fullNameCol, setFullNameCol] = useState("Full Name");
  const [dobCol, setDobCol] = useState("Date of Birth");
  const [mobileCol, setMobileCol] = useState("Mobile");
  const [collegeCol, setCollegeCol] = useState("College Name");
  const [paymentStatusCol, setPaymentStatusCol] = useState("Payment Status");
  const [eventsCol, setEventsCol] = useState("Events");
  const [utrCol, setUtrCol] = useState("UTR");

  const [busyImport, setBusyImport] = useState(false);
  const [preview, setPreview] = useState<DryRunPreview | null>(null);
  const [commitResult, setCommitResult] = useState<CommitSummary | null>(null);

  const [busyRecon, setBusyRecon] = useState(false);
  const [recon, setRecon] = useState<ReconciliationReport | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setCsvText(text);
    setPreview(null);
    setCommitResult(null);
  };

  const runImport = async (mode: "dry_run" | "commit") => {
    if (!csvText.trim()) {
      pushToast("Upload or paste a Google Form CSV export first.", "warning");
      return;
    }
    setBusyImport(true);
    try {
      const res = await fetch("/api/admin/legacy-import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode,
          csvText,
          mapping: {
            fullName: fullNameCol.trim(),
            dob: dobCol.trim(),
            mobile: mobileCol.trim(),
            collegeName: collegeCol.trim(),
            paymentStatus: paymentStatusCol.trim(),
            events: eventsCol.trim() || undefined,
            utrReference: utrCol.trim() || undefined,
          },
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        error?: string;
        preview?: DryRunPreview;
        result?: CommitSummary;
      };
      if (!res.ok) {
        pushToast(json.error ?? "Legacy CSV import failed.", "error");
        return;
      }
      if (mode === "dry_run" && json.preview) {
        setPreview(json.preview);
        setCommitResult(null);
        pushToast(
          `Dry-run complete: ${json.preview.validNewCount} new row(s) ready.`,
          "success"
        );
      } else if (mode === "commit" && json.result) {
        setCommitResult(json.result);
        pushToast(
          `Imported ${json.result.importedCount} grandfathered all_events participant(s).`,
          "success"
        );
      }
    } finally {
      setBusyImport(false);
    }
  };

  const runReconciliation = async (liveGateway: boolean) => {
    setBusyRecon(true);
    try {
      const res = await fetch(`/api/admin/reconciliation${liveGateway ? "?live=1" : ""}`);
      const json = (await res.json().catch(() => ({}))) as ReconciliationReport & {
        error?: string;
      };
      if (!res.ok || !json.summary) {
        pushToast(json.error ?? "Reconciliation failed.", "error");
        return;
      }
      setRecon(json);
      pushToast("Payment reconciliation report updated.", "success");
    } finally {
      setBusyRecon(false);
    }
  };

  return (
    <div className="space-y-6">
      <Card accentVar="var(--gold)" className="space-y-5 p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <Badge tone="gold">L2 Grandfathering · Google Form CSV</Badge>
            <h2 className="mt-2 font-[family-name:var(--font-display)] text-xl font-extrabold text-[var(--text)]">
              Legacy Registration Import (all_events entitlement)
            </h2>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              Deduplicates by mobile + DOB + name, marks <code>source=&apos;legacy_import&apos;</code>{" "}
              and <code>entitlement=&apos;all_events&apos;</code> without re-charging, and assigns
              permanent <code>TRACESTONE_27_XXXXXXXX</code> IDs.
            </p>
          </div>
          <a
            href="/api/admin/id-delivery"
            className="inline-flex min-h-10 items-center gap-1.5 rounded-[var(--radius-pill)] bg-[var(--blue)] px-4 py-2 text-xs font-bold text-[var(--cream)]"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>Export ID Delivery List CSV</span>
          </a>
        </div>

        <div className="grid gap-3 sm:grid-cols-4">
          <Input label="Name Column" value={fullNameCol} onChange={(e) => setFullNameCol(e.target.value)} />
          <Input label="DOB Column" value={dobCol} onChange={(e) => setDobCol(e.target.value)} />
          <Input label="Mobile Column" value={mobileCol} onChange={(e) => setMobileCol(e.target.value)} />
          <Input label="College Column" value={collegeCol} onChange={(e) => setCollegeCol(e.target.value)} />
          <Input label="Payment Status Col" value={paymentStatusCol} onChange={(e) => setPaymentStatusCol(e.target.value)} />
          <Input label="Events Col (Optional)" value={eventsCol} onChange={(e) => setEventsCol(e.target.value)} />
          <Input label="UTR Ref Col (Optional)" value={utrCol} onChange={(e) => setUtrCol(e.target.value)} />
          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-semibold text-[var(--text)]">Upload CSV File</span>
            <input
              type="file"
              accept=".csv,text/csv"
              onChange={handleFileChange}
              className="text-xs text-[var(--text-muted)]"
            />
          </label>
        </div>

        <label className="block">
          <span className="mb-1 block text-xs font-bold text-[var(--text-muted)] uppercase">
            CSV Contents
          </span>
          <textarea
            rows={4}
            value={csvText}
            onChange={(e) => setCsvText(e.target.value)}
            placeholder="Full Name,Date of Birth,Mobile,College Name,Payment Status,Events"
            className="w-full rounded-[var(--radius-md)] border border-[var(--border-strong)]/20 bg-[var(--bg)] p-3 font-mono text-xs text-[var(--text)]"
          />
        </label>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            disabled={busyImport}
            onClick={() => runImport("dry_run")}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-[var(--radius-pill)] border border-[var(--border-strong)]/25 px-5 py-2 text-xs font-bold text-[var(--text)]"
          >
            <Upload className="h-4 w-4" aria-hidden="true" />
            <span>Dry-Run Preview</span>
          </button>
          <button
            type="button"
            disabled={busyImport || !preview || preview.validNewCount === 0}
            onClick={() => runImport("commit")}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-[var(--radius-pill)] bg-[var(--blue)] px-5 py-2 text-xs font-bold text-[var(--cream)] disabled:opacity-45"
          >
            <span>Commit Valid Rows ({preview?.validNewCount ?? 0})</span>
          </button>
        </div>

        {preview ? (
          <div className="rounded-[var(--radius-md)] bg-[var(--bg-alt)] p-4 text-xs">
            <p className="font-bold text-[var(--text)]">
              Dry Run: {preview.totalRows} total · {preview.validNewCount} new ·{" "}
              {preview.duplicateCsvCount} CSV dupes · {preview.duplicateDbCount} DB dupes ·{" "}
              {preview.invalidCount} invalid
            </p>
          </div>
        ) : null}

        {commitResult ? (
          <div className="rounded-[var(--radius-md)] border border-[var(--teal)] bg-[var(--teal-tint)] p-4 text-xs text-[var(--text)]">
            <p className="font-bold">
              Committed {commitResult.importedCount} participant(s) with Legacy pass (all events).
            </p>
          </div>
        ) : null}
      </Card>

      <Card accentVar="var(--blue)" className="space-y-4 p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <Badge tone="blue">P2 Reconciliation</Badge>
            <h2 className="mt-2 font-[family-name:var(--font-display)] text-xl font-extrabold text-[var(--text)]">
              Payment &amp; Order Mismatch Report
            </h2>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={busyRecon}
              onClick={() => runReconciliation(false)}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-[var(--radius-pill)] border border-[var(--border-strong)]/25 px-4 py-2 text-xs font-bold text-[var(--text)]"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Check DB Integrity</span>
            </button>
            <button
              type="button"
              disabled={busyRecon}
              onClick={() => runReconciliation(true)}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-[var(--radius-pill)] bg-[var(--blue)] px-4 py-2 text-xs font-bold text-[var(--cream)]"
            >
              <span>Cross-Check Gateway</span>
            </button>
          </div>
        </div>

        {recon ? (
          <div className="grid gap-3 rounded-[var(--radius-md)] bg-[var(--bg-alt)] p-4 text-xs sm:grid-cols-2">
            <p>
              Orders: <strong>{recon.summary.totalOrders}</strong> · Payments:{" "}
              <strong>{recon.summary.totalPayments}</strong> · Mode:{" "}
              <strong>{recon.summary.gatewayMode}</strong>
            </p>
            <p>
              Paid missing payment: <strong>{recon.mismatches.paidOrderWithoutPayment.length}</strong>{" "}
              · Amount mismatches: <strong>{recon.mismatches.amountMismatches.length}</strong> ·
              Gateway mismatches: <strong>{recon.mismatches.gatewayMismatches.length}</strong>
            </p>
          </div>
        ) : null}
      </Card>
    </div>
  );
}
