"use client";

import { useState } from "react";
import Script from "next/script";
import { ShieldCheck, Trash2 } from "lucide-react";
import { Input, useToast } from "@/components/ui";

export function DeletionRequestClient({
  turnstileSiteKey = null,
}: {
  turnstileSiteKey?: string | null;
}) {
  const { pushToast } = useToast();
  const [participantId, setParticipantId] = useState("");
  const [dob, setDob] = useState("");
  const [reason, setReason] = useState("");
  const [turnstileToken, setTurnstileToken] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirmation, setConfirmation] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErrorMsg(null);
    setConfirmation(null);

    try {
      const res = await fetch("/api/privacy/deletion-request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          participantId: participantId.trim(),
          dob: dob.trim(),
          reason: reason.trim(),
          turnstileToken: turnstileToken || undefined,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        message?: string;
        error?: string;
      };
      if (!res.ok) {
        const msg = json.error || "Unable to submit deletion request.";
        setErrorMsg(msg);
        pushToast(msg, "error");
        return;
      }
      setConfirmation(
        json.message ||
          "Erasure request queued. Organisers will verify and process this request."
      );
      pushToast("DPDP deletion request queued.", "success");
      setParticipantId("");
      setDob("");
      setReason("");
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          label="Participant ID"
          required
          value={participantId}
          onChange={(e) => setParticipantId(e.target.value)}
          placeholder="TRACESTONE_27_12345678"
        />
        <Input
          label="Date of Birth"
          type="date"
          required
          value={dob}
          onChange={(e) => setDob(e.target.value)}
        />
      </div>

      <label className="flex flex-col gap-1.5">
        <span className="text-sm font-semibold text-[var(--text)]">
          Optional Note / Scope
        </span>
        <textarea
          rows={2}
          maxLength={500}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder="e.g., Remove my personal contact details after TRACES '27 concludes."
          className="w-full rounded-[var(--radius-md)] border border-[var(--border-strong)] bg-[var(--raised)] px-4 py-2.5 text-sm text-[var(--ivory)] placeholder:text-[var(--dim)]"
        />
      </label>

      {turnstileSiteKey ? (
        <div className="pt-1">
          <Script
            src="https://challenges.cloudflare.com/turnstile/v0/api.js"
            strategy="afterInteractive"
            onLoad={() => {
              const target = document.getElementById("traces-privacy-turnstile");
              if (target && window.turnstile) {
                window.turnstile.render(target, {
                  sitekey: turnstileSiteKey,
                  callback: (t) => setTurnstileToken(t),
                });
              }
            }}
          />
          <div id="traces-privacy-turnstile" />
        </div>
      ) : null}

      {errorMsg ? (
        <p role="alert" className="text-sm font-bold text-[var(--red)]">
          {errorMsg}
        </p>
      ) : null}

      {confirmation ? (
        <div
          role="status"
          className="flex items-start gap-2 rounded-[var(--radius-md)] border border-[var(--aqua)]/40 bg-[var(--teal)]/15 p-3 text-sm font-semibold text-[var(--ivory)]"
        >
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[var(--aqua)]" aria-hidden="true" />
          <span>{confirmation}</span>
        </div>
      ) : null}

      <button
        type="submit"
        disabled={busy}
        className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius-pill)] bg-[var(--blue)] px-5 py-2 text-sm font-bold text-[var(--cream)] disabled:opacity-50"
      >
        <Trash2 className="h-4 w-4" aria-hidden="true" />
        <span>{busy ? "Verifying & Submitting..." : "Submit Erasure Request"}</span>
      </button>
    </form>
  );
}
