"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { LogIn, UserPlus } from "lucide-react";
import { Card, Input, useToast } from "@/components/ui";

export function LoginClient({ authReady }: { authReady: boolean }) {
  const router = useRouter();
  const { pushToast } = useToast();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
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
      const json = (await res.json().catch(() => ({}))) as { error?: { message?: string } | string; message?: string };
      if (!res.ok) {
        const msg =
          typeof json.error === "string"
            ? json.error
            : json.error?.message || json.message || "Authentication failed.";
        pushToast(msg, "error");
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
        <div className="mb-6 rounded-[var(--radius-md)] border border-[var(--crimson-deep)]/30 bg-[var(--crimson-deep)]/10 p-4 text-sm text-[var(--crimson-deep)]">
          Database and authentication secrets (`DATABASE_URL` + `BETTER_AUTH_SECRET`) are pending
          Neon provisioning. Account sign-in activates immediately once provisioned.
        </div>
      ) : null}

      <div className="mb-6 flex gap-2 border-b border-[var(--ink)]/12 pb-4">
        <button
          type="button"
          onClick={() => setMode("signin")}
          className={`inline-flex min-h-10 items-center gap-1.5 rounded-[var(--radius-pill)] px-4 py-1.5 text-sm font-bold ${
            mode === "signin"
              ? "bg-[var(--ink)] text-[var(--ivory)]"
              : "text-[var(--muted)] hover:bg-[var(--paper)]"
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
              ? "bg-[var(--ink)] text-[var(--ivory)]"
              : "text-[var(--muted)] hover:bg-[var(--paper)]"
          }`}
        >
          <UserPlus className="h-4 w-4" aria-hidden="true" />
          <span>Create Account</span>
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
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
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-[var(--radius-pill)] bg-[var(--blue)] px-6 py-2.5 text-sm font-bold text-[var(--ivory)] hover:opacity-95 disabled:opacity-50"
        >
          <span>
            {submitting
              ? "Please wait…"
              : mode === "signin"
                ? "Sign In to Dashboard"
                : "Create Participant Account"}
          </span>
        </button>
      </form>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--ink)]/10 pt-4 text-xs text-[var(--muted)]">
        <Link href="/lookup" className="font-semibold text-[var(--blue)] hover:underline">
          Verify by Participant ID →
        </Link>
        <Link href="/register" className="font-semibold text-[var(--ink)] hover:underline">
          New Registration →
        </Link>
      </div>
    </Card>
  );
}
