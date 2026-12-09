"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { LogIn, UserPlus } from "lucide-react";
import { Card, Input, useToast } from "@/components/ui";

export function LoginClient({ authReady }: { authReady: boolean }) {
  const router = useRouter();
  const { pushToast } = useToast();
  const [mode, setMode] = useState<"signin" | "signup" | "totp">("signin");
  const [name, setName] = useState("");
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

      const endpoint =
        mode === "signin" ? "/api/auth/sign-in/email" : "/api/auth/sign-up/email";
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          mode === "signin"
            ? { email: email.trim(), password }
            : { name: name.trim(), email: email.trim(), password }
        ),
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
      pushToast(mode === "signin" ? "Signed in!" : "Account created!", "success");
      router.push("/dashboard");
      router.refresh();
    } catch {
      pushToast("Unable to reach authentication service.", "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card className="p-6 sm:p-8">
      {!authReady ? (
        <div className="mb-6 rounded-[var(--radius-md)] border border-[var(--crimson)] bg-[var(--crimson-tint)] p-4 text-sm text-[var(--text)]">
          Database and authentication services are currently offline or pending provisioning.
          Account sign-in activates immediately once server configuration is active.
        </div>
      ) : null}

      <div className="mb-6 flex gap-2 border-b border-[var(--border-strong)]/12 pb-4">
        <button
          type="button"
          onClick={() => setMode("signin")}
          className={`inline-flex min-h-10 items-center gap-1.5 rounded-[var(--radius-pill)] px-4 py-1.5 text-sm font-bold ${
            mode === "signin"
              ? "bg-[var(--blue)] text-white"
              : "text-[var(--text-muted)] hover:bg-[var(--bg-alt)]"
          }`}
        >
          <LogIn className="h-4 w-4" aria-hidden="true" />
          <span>Sign In</span>
        </button>
        <button
          type="button"
          onClick={() => setMode("signup")}
          className={`inline-flex min-h-10 items-center gap-1.5 rounded-[var(--radius-pill)] px-4 py-1.5 text-sm font-bold ${
            mode === "signup"
              ? "bg-[var(--blue)] text-white"
              : "text-[var(--text-muted)] hover:bg-[var(--bg-alt)]"
          }`}
        >
          <UserPlus className="h-4 w-4" aria-hidden="true" />
          <span>Create Account</span>
        </button>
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
            {mode === "signup" ? (
              <Input
                label="Full Name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            ) : null}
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
          className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-[var(--radius-pill)] bg-[var(--blue)] px-6 py-2.5 text-sm font-bold text-white hover:opacity-95 disabled:opacity-50"
        >
          <span>
            {submitting
              ? "Please wait…"
              : mode === "totp"
                ? "Verify Authenticator Code"
                : mode === "signin"
                  ? "Sign In to Dashboard"
                  : "Create Participant Account"}
          </span>
        </button>
      </form>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-strong)]/10 pt-4 text-xs text-[var(--text-muted)]">
        <Link href="/lookup" className="font-semibold text-[var(--blue-text)] hover:underline">
          Verify by Participant ID →
        </Link>
        <Link href="/register" className="font-semibold text-[var(--text)] hover:underline">
          New Registration →
        </Link>
      </div>
    </Card>
  );
}
