"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { AlertCircle, ArrowRight, CheckCircle2, Download, FileCheck2, Lock, LogOut } from "lucide-react";
import { Badge, Card, Input } from "@/components/ui";

interface AckStatusResponse {
  authenticated: boolean;
  available: boolean;
  publicId?: string;
  uploadedAt?: string | null;
  error?: string;
}

export function AcknowledgementLookupClient({
  category,
  title,
  subtitle,
}: {
  category: "music" | "dance";
  title: string;
  subtitle: string;
}) {
  const [participantId, setParticipantId] = useState("");
  const [dob, setDob] = useState("");
  const [status, setStatus] = useState<AckStatusResponse | null>(null);
  const [checkingSession, setCheckingSession] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadStatus = useCallback(async () => {
    setCheckingSession(true);
    try {
      const res = await fetch(`/api/acknowledgements/status?category=${category}`, {
        cache: "no-store",
      });
      if (res.status === 401) {
        setStatus({ authenticated: false, available: false });
        return;
      }
      const json = (await res.json()) as AckStatusResponse;
      setStatus(json);
    } catch {
      setStatus({ authenticated: false, available: false });
    } finally {
      setCheckingSession(false);
    }
  }, [category]);

  useEffect(() => {
    void loadStatus();
  }, [loadStatus]);

  const handleVerify = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/lookup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          participantId: participantId.trim(),
          dob: dob.trim(),
        }),
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setErrorMsg(json.error ?? "We could not verify that Registration ID and Date of Birth.");
        return;
      }
      await loadStatus();
    } catch {
      setErrorMsg("Network error while verifying credentials.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleSignOut = async () => {
    await fetch("/api/lookup", { method: "DELETE" });
    setStatus({ authenticated: false, available: false });
    setParticipantId("");
    setDob("");
  };

  const otherCategory = category === "music" ? "dance" : "music";
  const otherLabel = category === "music" ? "Dance Acknowledgements" : "Music Acknowledgements";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-3xl">
          <Badge tone={category === "music" ? "teal" : "magenta"}>
            {category === "music" ? "Music Club Downloads" : "Dance Club Downloads"}
          </Badge>
          <h1 className="text-display-lg mt-4 text-[var(--text)]">{title}</h1>
          <p className="mt-3 text-base text-[var(--text-muted)] sm:text-lg">{subtitle}</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Link
            href={`/acknowledgements/${otherCategory}`}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-[var(--radius-pill)] border border-[var(--border-strong)]/20 bg-[var(--bg-alt)] px-4 py-2 text-xs font-bold text-[var(--text)] hover:border-[var(--amber)]"
          >
            <span>{otherLabel}</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
          <Link
            href="/lookup"
            className="inline-flex min-h-11 items-center gap-1.5 text-sm font-bold text-[var(--blue-text)] hover:underline"
          >
            <span>Full Lookup Portal</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>

      {checkingSession ? (
        <Card className="p-6 text-sm text-[var(--text-muted)]">
          Checking participant verification session...
        </Card>
      ) : !status?.authenticated ? (
        <Card accentVar="var(--amber)" className="p-6 sm:p-8">
          <form onSubmit={handleVerify} className="space-y-5">
            <div className="space-y-1">
              <h2 className="font-[family-name:var(--font-display)] text-xl font-extrabold text-[var(--text)]">
                Verify Registration ID &amp; Date of Birth
              </h2>
              <p className="text-sm text-[var(--text-muted)]">
                Only verified participants can access their own acknowledgement PDF. Supports TB / TG / TU
                IDs and legacy TRACESTONE_27 / TR27 IDs.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Registration ID"
                placeholder="e.g. TB5821"
                value={participantId}
                onChange={(e) => setParticipantId(e.target.value)}
                required
                autoComplete="off"
              />
              <Input
                label="Date of Birth"
                type="date"
                value={dob}
                onChange={(e) => setDob(e.target.value)}
                required
              />
            </div>

            {errorMsg ? (
              <div className="flex items-center gap-2 rounded-[var(--radius-md)] border border-[var(--crimson)]/40 bg-[var(--crimson)]/10 p-3 text-sm font-semibold text-[var(--red)]">
                <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{errorMsg}</span>
              </div>
            ) : null}

            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
                <Lock className="h-3.5 w-3.5 text-[var(--amber)]" aria-hidden="true" />
                <span>Rate-limited &amp; protected · Never accessible via public links.</span>
              </p>
              <button
                type="submit"
                disabled={submitting || !participantId.trim() || !dob.trim()}
                className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius-pill)] bg-ember px-6 py-2.5 text-sm font-extrabold text-[var(--night)] shadow-ember transition hover:brightness-110 disabled:opacity-50"
              >
                <FileCheck2 className="h-4 w-4" aria-hidden="true" />
                <span>{submitting ? "Verifying..." : "Unlock My Acknowledgement"}</span>
              </button>
            </div>
          </form>
        </Card>
      ) : (
        <Card
          accentVar={status.available ? "var(--teal)" : "var(--amber)"}
          className="space-y-5 p-6 sm:p-8"
        >
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border-strong)]/15 pb-4">
            <div>
              <Badge tone="teal">Verified Session · {status.publicId}</Badge>
              <h2 className="mt-2 font-[family-name:var(--font-display)] text-xl font-extrabold text-[var(--text)]">
                {category === "music" ? "Music Competition Acknowledgement" : "Dance Competition Acknowledgement"}
              </h2>
            </div>
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-[var(--radius-pill)] border border-[var(--border-strong)]/20 px-4 py-1.5 text-xs font-bold text-[var(--text)]"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Switch Participant</span>
            </button>
          </div>

          {status.available ? (
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[var(--teal)]" aria-hidden="true" />
                <div className="space-y-1">
                  <p className="text-sm font-bold text-[var(--text)]">
                    Your {category} acknowledgement PDF is ready.
                  </p>
                  <p className="text-xs text-[var(--text-muted)]">
                    File: <span className="font-mono">{status.publicId}-{category}.pdf</span>
                  </p>
                </div>
              </div>
              <a
                href={`/api/acknowledgements/download?category=${category}`}
                download={`${status.publicId}-${category}.pdf`}
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-[var(--radius-pill)] bg-ember px-6 py-2.5 text-sm font-extrabold text-[var(--night)] shadow-ember transition hover:brightness-110"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                <span>Download Acknowledgement (PDF)</span>
              </a>
            </div>
          ) : (
            <div className="flex items-start gap-3 rounded-[var(--radius-md)] border border-[var(--amber)]/30 bg-[var(--bg-alt)] p-4">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-[var(--amber)]" aria-hidden="true" />
              <div className="space-y-1">
                <p className="text-sm font-semibold text-[var(--text)]">
                  Your acknowledgement isn’t available yet. Contact the Help Desk.
                </p>
                <p className="text-xs text-[var(--text-muted)]">
                  Once the organising committee uploads {status.publicId}-{category}.pdf, your private
                  download button will appear automatically here.
                </p>
              </div>
            </div>
          )}
        </Card>
      )}
    </div>
  );
}
