"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { KeyRound, LogIn, Mail, ShieldCheck } from "lucide-react";
import { Badge, Card, Input, useToast } from "@/components/ui";

export function AdminLoginClient({
  nextPath = "/admin",
  initialResetToken,
}: {
  nextPath?: string;
  initialResetToken?: string | null;
}) {
  const router = useRouter();
  const { pushToast } = useToast();
  const [view, setView] = useState<"signin" | "totp" | "forgot" | "reset">(
    initialResetToken ? "reset" : "signin"
  );
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [totpCode, setTotpCode] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const safeNext =
    nextPath.startsWith("/") && !nextPath.startsWith("//") ? nextPath : "/admin";

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/admin/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), password }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        twoFactorRedirect?: boolean;
        error?: string;
      };
      if (!res.ok || !json.ok) {
        setErrorMsg(json.error || "Invalid email or password.");
        return;
      }
      if (json.twoFactorRedirect) {
        setView("totp");
        pushToast("Enter the 6-digit code from your authenticator app.", "info");
        return;
      }
      pushToast("Signed in to Admin Portal.", "success");
      router.push(safeNext);
      router.refresh();
    } catch {
      setErrorMsg("Unable to reach authentication service.");
    } finally {
      setBusy(false);
    }
  };

  const handleTotpVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/auth/two-factor/verify-totp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: totpCode.trim() }),
      });
      if (!res.ok) {
        setErrorMsg("Invalid authentication code.");
        return;
      }
      pushToast("Two-factor authentication verified.", "success");
      router.push(safeNext);
      router.refresh();
    } catch {
      setErrorMsg("Unable to verify code.");
    } finally {
      setBusy(false);
    }
  };

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/admin/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim() }),
      });
      const json = (await res.json().catch(() => ({}))) as { message?: string; error?: string };
      if (!res.ok) {
        setErrorMsg(json.error || "Unable to request reset.");
        return;
      }
      pushToast(
        json.message || "If an active staff account matches, a reset link was dispatched.",
        "info"
      );
      setView("signin");
    } catch {
      setErrorMsg("Unable to request password reset.");
    } finally {
      setBusy(false);
    }
  };

  const handleCompleteReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!initialResetToken) return;
    setBusy(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          newPassword,
          token: initialResetToken,
        }),
      });
      if (!res.ok) {
        setErrorMsg("Reset link invalid or expired.");
        return;
      }
      pushToast("Password updated. Sign in with your new password.", "success");
      setNewPassword("");
      setView("signin");
    } catch {
      setErrorMsg("Unable to complete password reset.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card accentVar="var(--gold)" className="mx-auto max-w-md space-y-5 p-6 sm:p-8">
      <div className="space-y-1">
        <Badge tone="gold">Authorised Staff Only</Badge>
        <h2 className="font-[family-name:var(--font-display)] text-2xl font-extrabold text-[var(--text)]">
          {view === "totp"
            ? "Verify Authenticator Code"
            : view === "forgot"
              ? "Reset Staff Password"
              : view === "reset"
                ? "Set New Staff Password"
                : "TRACES '27 Admin Sign In"}
        </h2>
        <p className="text-xs text-[var(--text-muted)]">
          Idle timeout 30 min · Max session 12 hours · No public registration.
        </p>
      </div>

      {errorMsg ? (
        <div
          role="alert"
          className="rounded-[var(--radius-md)] border border-[var(--rose)]/40 bg-[var(--crimson-tint)] px-4 py-3 text-sm font-semibold text-[var(--rose)]"
        >
          {errorMsg}
        </div>
      ) : null}

      {view === "signin" ? (
        <form onSubmit={handleSignIn} className="space-y-4">
          <Input
            label="Staff Email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <Input
            label="Password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <button
            type="submit"
            disabled={busy}
            className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-[var(--radius-pill)] bg-[var(--gold)] px-6 py-2.5 text-sm font-extrabold text-[var(--night)] hover:opacity-95 disabled:opacity-50"
          >
            <LogIn className="h-4 w-4" aria-hidden="true" />
            <span>{busy ? "Signing In..." : "Sign In"}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setErrorMsg(null);
              setView("forgot");
            }}
            className="w-full text-center text-xs font-semibold text-[var(--amber)] hover:underline"
          >
            Forgot password or first-time setup?
          </button>
        </form>
      ) : null}

      {view === "totp" ? (
        <form onSubmit={handleTotpVerify} className="space-y-4">
          <Input
            label="6-digit TOTP Code"
            inputMode="numeric"
            maxLength={12}
            required
            value={totpCode}
            onChange={(e) => setTotpCode(e.target.value)}
          />
          <button
            type="submit"
            disabled={busy}
            className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-[var(--radius-pill)] bg-[var(--gold)] px-6 py-2.5 text-sm font-extrabold text-[var(--night)] disabled:opacity-50"
          >
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            <span>{busy ? "Verifying..." : "Verify 2FA Code"}</span>
          </button>
        </form>
      ) : null}

      {view === "forgot" ? (
        <form onSubmit={handleForgotSubmit} className="space-y-4">
          <Input
            label="Registered Staff Email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <button
            type="submit"
            disabled={busy}
            className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-[var(--radius-pill)] bg-[var(--gold)] px-6 py-2.5 text-sm font-extrabold text-[var(--night)] disabled:opacity-50"
          >
            <Mail className="h-4 w-4" aria-hidden="true" />
            <span>{busy ? "Requesting..." : "Send Reset Link"}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setErrorMsg(null);
              setView("signin");
            }}
            className="w-full text-center text-xs font-semibold text-[var(--text-muted)] hover:underline"
          >
            Back to Sign In
          </button>
        </form>
      ) : null}

      {view === "reset" ? (
        <form onSubmit={handleCompleteReset} className="space-y-4">
          <Input
            label="New Password (min 8 characters)"
            type="password"
            minLength={8}
            required
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
          />
          <button
            type="submit"
            disabled={busy}
            className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-[var(--radius-pill)] bg-[var(--gold)] px-6 py-2.5 text-sm font-extrabold text-[var(--night)] disabled:opacity-50"
          >
            <KeyRound className="h-4 w-4" aria-hidden="true" />
            <span>{busy ? "Updating..." : "Save Password"}</span>
          </button>
        </form>
      ) : null}
    </Card>
  );
}
