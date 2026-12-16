"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Script from "next/script";
import { AlertCircle, Calendar, Lock, LogOut, MapPin, Search } from "lucide-react";
import { DigitalPassCard, type DigitalPassData } from "@/components/pass/DigitalPassCard";
import { Badge, Card, Input, useToast } from "@/components/ui";

interface LookupEventStatus {
  slug: string;
  title: string;
  dateDisplay: string;
  timeDisplay: string;
  venueName: string;
  registrationStatus: string;
  participationStatus: string;
  completionStatus: string;
}

interface LookupParticipantView {
  publicId: string;
  fullName: string;
  collegeName: string;
  department: string | null;
  yearOfStudy: string | null;
  maskedMobile: string;
  entitlement: string;
  packageLabel: string;
  paymentStatus: string;
  counters: {
    totalEvents: number;
    completedEvents: number;
    remainingEvents: number;
  };
  events: LookupEventStatus[];
  attendanceCount: number;
  pass: DigitalPassData | null;
}

declare global {
  interface Window {
    turnstile?: {
      render: (
        el: string | HTMLElement,
        opts: { sitekey: string; callback: (token: string) => void }
      ) => void;
    };
  }
}

export function LookupClient({
  turnstileSiteKey = null,
}: {
  turnstileSiteKey?: string | null;
}) {
  const { pushToast } = useToast();
  const [participantId, setParticipantId] = useState("");
  const [dob, setDob] = useState("");
  const [turnstileToken, setTurnstileToken] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [participant, setParticipant] = useState<LookupParticipantView | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/lookup", { method: "GET", cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((json: { authenticated?: boolean; participant?: LookupParticipantView } | null) => {
        if (active && json?.authenticated && json.participant) {
          setParticipant(json.participant);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/lookup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
        body: JSON.stringify({
          participantId: participantId.trim(),
          dob: dob.trim(),
          turnstileToken: turnstileToken || undefined,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        authenticated?: boolean;
        participant?: LookupParticipantView;
        error?: string;
      };
      if (!res.ok || !json.authenticated || !json.participant) {
        const msg = json.error || "Details don't match";
        setErrorMsg(msg);
        pushToast(msg, "error");
        return;
      }
      setParticipant(json.participant);
    } catch {
      setErrorMsg("Unable to reach verification service.");
      pushToast("Unable to reach verification service.", "error");
    } finally {
      setLoading(false);
    }
  };

  const handleSignOut = async () => {
    await fetch("/api/lookup", { method: "DELETE" });
    setParticipant(null);
    setParticipantId("");
    setDob("");
    setErrorMsg(null);
    pushToast("Lookup session cleared.", "info");
  };

  return (
    <div className="space-y-6">
      {turnstileSiteKey ? (
        <Script
          src="https://challenges.cloudflare.com/turnstile/v0/api.js"
          strategy="afterInteractive"
          onLoad={() => {
            const target = document.getElementById("traces-turnstile-box");
            if (target && window.turnstile) {
              window.turnstile.render(target, {
                sitekey: turnstileSiteKey,
                callback: (token: string) => setTurnstileToken(token),
              });
            }
          }}
        />
      ) : null}

      {!participant ? (
        <Card accentVar="var(--blue)" className="p-6 sm:p-8">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Participant ID"
                placeholder="e.g. TB5821 or legacy ID"
                required
                value={participantId}
                onChange={(e) => setParticipantId(e.target.value)}
              />
              <Input
                label="Date of Birth"
                type="date"
                required
                value={dob}
                onChange={(e) => setDob(e.target.value)}
              />
            </div>

            {turnstileSiteKey ? <div id="traces-turnstile-box" className="pt-1" /> : null}

            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
                <Lock className="h-3.5 w-3.5 text-[var(--blue-text)]" aria-hidden="true" />
                <span>
                  15-minute signed session cookie · 5 failed attempts locks lookup for 15 minutes.
                </span>
              </p>
              <button
                type="submit"
                disabled={loading || !participantId.trim() || !dob.trim()}
                className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius-pill)] bg-[var(--blue)] px-6 py-2.5 text-sm font-semibold text-[var(--cream)] hover:opacity-95 disabled:opacity-50"
              >
                <Search className="h-4 w-4" aria-hidden="true" />
                <span>{loading ? "Verifying..." : "View My Registration"}</span>
              </button>
            </div>
          </form>
        </Card>
      ) : null}

      {errorMsg ? (
        <Card accentVar="var(--crimson)" className="flex items-center gap-3 p-5">
          <AlertCircle className="h-5 w-5 shrink-0 text-[var(--red)]" aria-hidden="true" />
          <p className="text-sm font-semibold text-[var(--red)]">{errorMsg}</p>
        </Card>
      ) : null}

      {participant ? (
        <div className="space-y-6">
          <Card accentVar="var(--teal)" className="p-6 sm:p-8">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--border-strong)]/10 pb-5">
              <div>
                <Badge tone="teal">Verified Participant Session</Badge>
                <h2 className="mt-2 font-[family-name:var(--font-display)] text-2xl font-extrabold text-[var(--text)]">
                  {participant.fullName}
                </h2>
                <p className="mt-1 font-[family-name:var(--font-mono)] text-sm font-bold text-[var(--blue-text)]">
                  {participant.publicId}
                </p>
                <p className="mt-1 text-sm text-[var(--text-muted)]">
                  {participant.collegeName}
                  {participant.department ? ` · ${participant.department}` : ""}
                  {participant.yearOfStudy ? ` · ${participant.yearOfStudy}` : ""}
                </p>
                <p className="mt-1 text-xs text-[var(--text-muted)]">
                  Mobile: {participant.maskedMobile} · Package: <strong>{participant.packageLabel}</strong> ·
                  Payment: <strong className="uppercase">{participant.paymentStatus}</strong>
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Link
                  href="/dashboard"
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-[var(--radius-pill)] bg-[var(--blue)] px-4 py-1.5 text-xs font-bold text-[var(--cream)]"
                >
                  <span>Open Portal Dashboard</span>
                </Link>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-[var(--radius-pill)] border border-[var(--border-strong)]/20 px-4 py-1.5 text-xs font-bold text-[var(--text)]"
                >
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Exit Session</span>
                </button>
              </div>
            </div>

            <dl className="mt-5 grid gap-4 sm:grid-cols-3">
              <div className="rounded-[var(--radius-md)] bg-[var(--bg-alt)] p-4">
                <dt className="text-xs font-bold text-[var(--text-muted)] uppercase">Total Events</dt>
                <dd className="mt-1 font-[family-name:var(--font-display)] text-2xl font-extrabold text-[var(--text)]">
                  {participant.counters.totalEvents}
                </dd>
              </div>
              <div className="rounded-[var(--radius-md)] bg-[var(--bg-alt)] p-4">
                <dt className="text-xs font-bold text-[var(--text-muted)] uppercase">Completed</dt>
                <dd className="mt-1 font-[family-name:var(--font-display)] text-2xl font-extrabold text-[var(--aqua)]">
                  {participant.counters.completedEvents}
                </dd>
              </div>
              <div className="rounded-[var(--radius-md)] bg-[var(--bg-alt)] p-4">
                <dt className="text-xs font-bold text-[var(--text-muted)] uppercase">Remaining</dt>
                <dd className="mt-1 font-[family-name:var(--font-display)] text-2xl font-extrabold text-[var(--blue-text)]">
                  {participant.counters.remainingEvents}
                </dd>
              </div>
            </dl>
          </Card>

          <Card className="space-y-4 p-6">
            <h3 className="font-[family-name:var(--font-display)] text-xl font-extrabold text-[var(--text)]">
              Registered Events &amp; Live Status
            </h3>
            {participant.events.length === 0 ? (
              <p className="text-sm text-[var(--text-muted)]">
                No competition rows assigned yet. Contact the registration desk with your ID if
                expecting events.
              </p>
            ) : (
              <div className="space-y-3">
                {participant.events.map((ev) => (
                  <div
                    key={ev.slug}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-md)] border border-[var(--border-strong)]/12 bg-[var(--bg-alt)] p-4"
                  >
                    <div>
                      <p className="font-bold text-[var(--text)]">{ev.title}</p>
                      <p className="mt-1 flex flex-wrap items-center gap-3 text-xs text-[var(--text-muted)]">
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                          {ev.dateDisplay} · {ev.timeDisplay}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                          {ev.venueName}
                        </span>
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2 text-xs">
                      <Badge tone="paper">Reg: {ev.registrationStatus}</Badge>
                      <Badge tone="blue">Stage: {ev.participationStatus.replace(/_/g, " ")}</Badge>
                      <Badge tone={ev.completionStatus === "Completed" ? "teal" : "gold"}>
                        {ev.completionStatus}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>

          {participant.pass ? <DigitalPassCard pass={participant.pass} /> : null}

          <Card className="flex flex-wrap items-center justify-between gap-3 p-5">
            <div>
              <h3 className="font-[family-name:var(--font-display)] text-base font-extrabold text-[var(--text)]">
                Music &amp; Dance Acknowledgements
              </h3>
              <p className="text-xs text-[var(--text-muted)]">
                Retrieve your private competition acknowledgement PDF using this verified session.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link
                href="/acknowledgements/music"
                className="inline-flex min-h-10 items-center rounded-[var(--radius-pill)] border border-[var(--teal)]/45 bg-[var(--teal)]/15 px-4 py-1.5 text-xs font-bold text-[var(--teal)] hover:bg-[var(--teal)]/25"
              >
                Music Acknowledgement
              </Link>
              <Link
                href="/acknowledgements/dance"
                className="inline-flex min-h-10 items-center rounded-[var(--radius-pill)] border border-[var(--amber)]/45 bg-[var(--amber)]/15 px-4 py-1.5 text-xs font-bold text-[var(--amber)] hover:bg-[var(--amber)]/25"
              >
                Dance Acknowledgement
              </Link>
            </div>
          </Card>
        </div>
      ) : null}
    </div>
  );
}
