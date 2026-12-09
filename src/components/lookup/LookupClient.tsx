"use client";

import { useState } from "react";
import { CheckCircle2, Lock, Search, ShieldCheck, Trophy } from "lucide-react";
import { DigitalPassCard, type DigitalPassData } from "@/components/pass/DigitalPassCard";
import { Badge, Card, Input, useToast } from "@/components/ui";

interface LookupResponse {
  error?: string;
  verified?: boolean;
  requiresEmailVerification?: boolean;
  summary?: {
    participantCode: string;
    passValid: boolean;
    registrationStatus: string;
    collegeName: string;
  };
  participant?: {
    participantCode: string;
    fullName: string;
    collegeName: string;
    department?: string | null;
    yearOfStudy?: string | null;
    registrationStatus: string;
    registeredEvents: string[];
    attendance: Array<{
      eventSlug: string | null;
      checkType: string;
      scannedAt: string;
      status: string;
    }>;
    achievements: Array<{
      eventSlug: string;
      position: number;
      awardCategory: string;
    }>;
    pass: DigitalPassData | null;
  };
}

export function LookupClient() {
  const { pushToast } = useToast();
  const [participantCode, setParticipantCode] = useState("");
  const [verificationEmail, setVerificationEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<LookupResponse | null>(null);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch("/api/lookup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          participantCode: participantCode.trim(),
          verificationEmail: verificationEmail.trim() || undefined,
        }),
      });
      const json = (await res.json()) as LookupResponse;
      if (!res.ok) {
        pushToast(json.error ?? "Lookup failed.", "error");
        setResult({ error: json.error });
        return;
      }
      setResult(json);
    } catch {
      pushToast("Unable to connect to verification service.", "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <Card accentVar="var(--blue)" className="p-6 sm:p-8">
        <form onSubmit={handleSearch} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Participant ID"
              placeholder="TRACES27-00001"
              required
              value={participantCode}
              onChange={(e) => setParticipantCode(e.target.value)}
            />
            <Input
              label="Registered Email (required for private pass details)"
              type="email"
              placeholder="participant@college.edu"
              value={verificationEmail}
              onChange={(e) => setVerificationEmail(e.target.value)}
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="flex items-center gap-1.5 text-xs text-[var(--muted)]">
              <Lock className="h-3.5 w-3.5 text-[var(--blue)]" aria-hidden="true" />
              <span>
                Public search confirms ID validity only. Supply registered email (or staff login) to
                view full digital pass &amp; attendance.
              </span>
            </p>
            <button
              type="submit"
              disabled={loading || !participantCode.trim()}
              className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius-pill)] bg-[var(--blue)] px-6 py-2.5 text-sm font-semibold text-[var(--ivory)] hover:opacity-95 disabled:opacity-50"
            >
              <Search className="h-4 w-4" aria-hidden="true" />
              <span>{loading ? "Searching…" : "Lookup Participant"}</span>
            </button>
          </div>
        </form>
      </Card>

      {result?.error ? (
        <Card accentVar="var(--crimson)" className="p-5">
          <p className="text-sm font-semibold text-[var(--crimson-deep)]">{result.error}</p>
        </Card>
      ) : null}

      {result?.summary && result.requiresEmailVerification ? (
        <Card accentVar="var(--teal)" className="p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Badge tone="teal">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Valid Participant ID</span>
            </Badge>
            <span className="font-[family-name:var(--font-mono)] text-sm font-bold text-[var(--ink)]">
              {result.summary.participantCode}
            </span>
          </div>
          <p className="mt-3 text-sm text-[var(--ink)]">
            Institution: <strong>{result.summary.collegeName}</strong> · Registration status:{" "}
            <strong>{result.summary.registrationStatus}</strong>
          </p>
          <p className="mt-2 text-xs text-[var(--muted)]">
            Enter the registered participant email above and search again to unlock full registered
            competitions, digital QR pass, and attendance records.
          </p>
        </Card>
      ) : null}

      {result?.verified && result.participant ? (
        <div className="space-y-6">
          {result.participant.pass ? (
            <DigitalPassCard pass={result.participant.pass} />
          ) : null}

          <div className="grid gap-5 md:grid-cols-2">
            <Card className="p-6">
              <div className="flex items-center gap-2 text-[var(--teal)]">
                <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
                <h2 className="font-[family-name:var(--font-display)] text-lg font-extrabold text-[var(--ink)]">
                  Venue Check-In History ({result.participant.attendance.length})
                </h2>
              </div>
              {result.participant.attendance.length === 0 ? (
                <p className="mt-2 text-sm text-[var(--muted)]">
                  No venue scans recorded yet. Present your QR pass at the event venue desk.
                </p>
              ) : (
                <ul className="mt-3 space-y-2 text-sm">
                  {result.participant.attendance.map((a, idx) => (
                    <li
                      key={idx}
                      className="flex items-center justify-between rounded-[var(--radius-sm)] bg-[var(--paper)] px-3 py-2"
                    >
                      <span className="font-semibold text-[var(--ink)]">
                        {a.eventSlug ?? a.checkType}
                      </span>
                      <Badge tone="teal">{a.status}</Badge>
                    </li>
                  ))}
                </ul>
              )}
            </Card>

            <Card className="p-6">
              <div className="flex items-center gap-2 text-[var(--gold)]">
                <Trophy className="h-5 w-5" aria-hidden="true" />
                <h2 className="font-[family-name:var(--font-display)] text-lg font-extrabold text-[var(--ink)]">
                  Published Achievements ({result.participant.achievements.length})
                </h2>
              </div>
              {result.participant.achievements.length === 0 ? (
                <p className="mt-2 text-sm text-[var(--muted)]">
                  No published awards yet. Verified podium results appear here automatically.
                </p>
              ) : (
                <ul className="mt-3 space-y-2 text-sm">
                  {result.participant.achievements.map((ach, idx) => (
                    <li
                      key={idx}
                      className="flex items-center justify-between rounded-[var(--radius-sm)] bg-[var(--paper)] px-3 py-2"
                    >
                      <span className="font-semibold text-[var(--ink)]">{ach.eventSlug}</span>
                      <Badge tone="gold">
                        #{ach.position} · {ach.awardCategory}
                      </Badge>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>
        </div>
      ) : null}
    </div>
  );
}
