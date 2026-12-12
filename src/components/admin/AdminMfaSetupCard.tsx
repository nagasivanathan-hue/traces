"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { KeyRound, ShieldCheck } from "lucide-react";
import { DESIGN_PALETTE } from "@/lib/contrast";
import { Card, Input, useToast } from "@/components/ui";

export function AdminMfaSetupCard({ email }: { email: string }) {
  const router = useRouter();
  const { pushToast } = useToast();
  const [password, setPassword] = useState("");
  const [totpUri, setTotpUri] = useState<string | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [backupCodes, setBackupCodes] = useState<string[]>([]);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);

  const handleEnableStart = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await fetch("/api/auth/two-factor/enable", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        totpURI?: string;
        backupCodes?: string[];
        error?: { message?: string } | string;
        message?: string;
      };
      if (!res.ok || !json.totpURI) {
        const msg =
          typeof json.error === "string"
            ? json.error
            : json.error?.message || json.message || "Unable to initiate TOTP enrollment.";
        pushToast(msg, "error");
        return;
      }

      setTotpUri(json.totpURI);
      setBackupCodes(json.backupCodes ?? []);
      const QRCode = await import("qrcode");
      const pngUrl = await QRCode.toDataURL(json.totpURI, {
        width: 220,
        margin: 2,
        color: { dark: DESIGN_PALETTE.ink, light: DESIGN_PALETTE.white },
      });
      setQrDataUrl(pngUrl);
      pushToast("Scan the QR code in your authenticator app and enter a 6-digit code.", "success");
    } catch {
      pushToast("Unable to connect to MFA enrollment endpoint.", "error");
    } finally {
      setBusy(false);
    }
  };

  const handleVerifyTotp = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await fetch("/api/auth/two-factor/verify-totp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: code.trim() }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        error?: { message?: string } | string;
        message?: string;
      };
      if (!res.ok) {
        const msg =
          typeof json.error === "string"
            ? json.error
            : json.error?.message || json.message || "Invalid TOTP verification code.";
        pushToast(msg, "error");
        return;
      }
      pushToast("TOTP MFA enabled! Reloading admin console.", "success");
      router.refresh();
    } catch {
      pushToast("Unable to verify TOTP code.", "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card accentVar="var(--magenta)" className="p-6 sm:p-8">
      <div className="flex items-start gap-3">
        <ShieldCheck className="mt-0.5 h-6 w-6 shrink-0 text-[var(--magenta)]" aria-hidden="true" />
        <div className="space-y-4">
          <div>
            <h2 className="font-[family-name:var(--font-display)] text-xl font-extrabold text-[var(--text)]">
              Enable Two-Factor Authentication (MFA) to Unlock Admin Console
            </h2>
            <p className="mt-1 text-sm text-[var(--text-muted)]">
              Signed in as <strong>{email}</strong>. All allowlisted TRACES &apos;27 staff
              accounts must enroll a TOTP authenticator app before accessing participant records or
              administrative mutations.
            </p>
          </div>

          {!totpUri ? (
            <form onSubmit={handleEnableStart} className="max-w-md space-y-3">
              <Input
                id="admin-mfa-password"
                label="Confirm Account Password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
              />
              <button
                type="submit"
                disabled={busy}
                className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius-pill)] bg-[var(--blue)] px-5 py-2 text-sm font-bold text-[var(--cream)] disabled:opacity-60"
              >
                <KeyRound className="h-4 w-4" aria-hidden="true" />
                <span>{busy ? "Generating TOTP Secret..." : "Set Up Authenticator App"}</span>
              </button>
            </form>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap items-start gap-6">
                {qrDataUrl ? (
                  <div className="rounded-[var(--radius-md)] border border-[var(--border-strong)]/15 bg-[var(--surface-card)] p-3">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={qrDataUrl}
                      alt="Authenticator TOTP enrollment QR code"
                      width={220}
                      height={220}
                    />
                  </div>
                ) : null}
                {backupCodes.length > 0 ? (
                  <div className="max-w-sm rounded-[var(--radius-md)] bg-[var(--bg-alt)] p-4 text-xs text-[var(--text)]">
                    <p className="font-bold uppercase tracking-wider text-[var(--text-muted)]">
                      Save Backup Codes Offline
                    </p>
                    <ul className="mt-2 grid grid-cols-2 gap-1 font-mono">
                      {backupCodes.map((b) => (
                        <li key={b}>{b}</li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </div>

              <form onSubmit={handleVerifyTotp} className="max-w-xs space-y-3">
                <Input
                  id="admin-mfa-code"
                  label="6-Digit Authenticator Code"
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]{6}"
                  maxLength={6}
                  required
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="123456"
                />
                <button
                  type="submit"
                  disabled={busy}
                  className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius-pill)] bg-[var(--magenta)] px-5 py-2 text-sm font-bold text-[var(--night)] disabled:opacity-60"
                >
                  <span>{busy ? "Verifying..." : "Verify & Activate MFA"}</span>
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </Card>
  );
}
