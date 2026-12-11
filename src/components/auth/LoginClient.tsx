"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { LogIn, ShieldCheck } from "lucide-react";
import { LookupClient } from "@/components/lookup/LookupClient";
import { Badge, Card, Input, useToast } from "@/components/ui";

export function LoginClient({
  authReady,
  turnstileSiteKey = null,
}: {
  authReady: boolean;
  turnstileSiteKey?: string | null;
}) {
  const router = useRouter();
  const { pushToast } = useToast();
  const [portalTab, setPortalTab] = useState<"participant" | "staff">("staff");
  const [mode, setMode] = useState<"signin" | "totp">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [totpCode, setTotpCode] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (mode === "totp") {
        const res = await fetch("/api/auth/two-factor/verify-totp", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ code: totpCode.trim() }),
        });
        const json = (await res.json().catch(() => ({}))) as {
          error?: { message?: string } | string;
          message?: string;
        };
        if (!res.ok) {
          const msg =
            typeof json.error === "string"
              ? json.error
              : json.error?.message || json.message || "Invalid 2FA verification code.";
          pushToast(msg, "error");
          return;
        }
        pushToast("Two-factor authentication verified!", "success");
        router.push("/admin");
        router.refresh();
        return;
      }

      const res = await fetch("/api/auth/sign-in/email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), password }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        twoFactorRedirect?: boolean;
        error?: { message?: string } | string;
        message?: string;
      };
      if (!res.ok) {
        const msg =
          typeof json.error === "string"
            ? json.error
            : json.error?.message || json.message || "Authentication failed.";
        pushToast(msg, "error");
        return;
      }
      if (json.twoFactorRedirect) {
        setMode("totp");
        pushToast("Enter the 6-digit code from your authenticator app.", "info");
        return;
      }
      pushToast("Signed in!", "success");
      const nextParam =
        typeof window !== "undefined"
          ? new URLSearchParams(window.location.search).get("next")
          : null;
      const safeNext =
        nextParam && nextParam.startsWith("/") && !nextParam.startsWith("//")
          ? nextParam
          : "/admin";
      router.push(safeNext);
      router.refresh();
    } catch {
      pushToast("Unable to reach authentication service.", "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setPortalTab("participant")}
          className={`inline-flex min-h-10 items-center gap-1.5 rounded-[var(--radius-pill)] px-4 py-1.5 text-sm font-bold ${
            portalTab === "participant"
              ? "bg-[var(--blue)] text-[var(--cream)]"
              : "border border-[var(--border-strong)]/25 bg-[var(--surface)] text-[var(--text)] hover:bg-[var(--raised)]"
          }`}
        >
          <span>Participant Portal (ID &amp; DOB)</span>
        </button>
        <button
          type="button"
          onClick={() => setPortalTab("staff")}
          className={`inline-flex min-h-10 items-center gap-1.5 rounded-[var(--radius-pill)] px-4 py-1.5 text-sm font-bold ${
            portalTab === "staff"
              ? "bg-[var(--blue)] text-[var(--cream)]"
              : "border border-[var(--border-strong)]/25 bg-[var(--surface)] text-[var(--text)] hover:bg-[var(--raised)]"
          }`}
        >
          <ShieldCheck className="h-4 w-4" aria-hidden="true" />
          <span>Organiser &amp; Coordinator Sign In</span>
        </button>
      </div>

      {portalTab === "participant" ? (
        <LookupClient turnstileSiteKey={turnstileSiteKey} />
      ) : (
        <Card className="p-6 sm:p-8">
          {!authReady ? (
            <div className="mb-6 rounded-[var(--radius-md)] border border-[var(--crimson)] bg-[var(--crimson-tint)] p-4 text-sm text-[var(--text)]">
              Database and authentication services are currently offline or pending provisioning.
              Staff sign-in activates immediately once server configuration is active.
            </div>
          ) : null}

          <div className="mb-5 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-strong)]/12 pb-4">
            <div>
              <Badge tone="ink">Staff &amp; Coordinator Access</Badge>
              <p className="mt-1 text-xs text-[var(--text-muted)]">
                Allowlisted faculty coordinators, student leads, judges, and desk staff sign in here.
                Registered participants do not create passwords — use{" "}
                <Link href="/lookup" className="font-semibold text-[var(--blue-text)] hover:underline">
                  Participant ID + DOB Lookup
                </Link>
                .
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === "totp" ? (
              <Input
                label="Authenticator 6-Digit Code"
                type="text"
                inputMode="numeric"
                pattern="[0-9]{6}"
                maxLength={6}
                required
                value={totpCode}
                onChange={(e) => setTotpCode(e.target.value)}
                placeholder="123456"
              />
            ) : (
              <>
                <Input
                  label="Email Address"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
                <Input
                  label="Password"
                  type="password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </>
            )}
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-[var(--radius-pill)] bg-[var(--blue)] px-6 py-2.5 text-sm font-bold text-[var(--cream)] hover:opacity-95 disabled:opacity-50"
            >
              <LogIn className="h-4 w-4" aria-hidden="true" />
              <span>
                {submitting
                  ? "Please wait…"
                  : mode === "totp"
                    ? "Verify Authenticator Code"
                    : "Sign In"}
              </span>
            </button>
          </form>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-strong)]/10 pt-4 text-xs text-[var(--text-muted)]">
            <Link href="/lookup" className="font-semibold text-[var(--blue-text)] hover:underline">
              Verify by Participant ID &amp; DOB →
            </Link>
            <Link href="/events" className="font-semibold text-[var(--text)] hover:underline">
              Browse 22 Competitions →
            </Link>
          </div>
        </Card>
      )}
    </div>
  );
}
