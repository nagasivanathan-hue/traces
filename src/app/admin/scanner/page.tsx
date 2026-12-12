import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, ShieldAlert } from "lucide-react";
import { AdminMfaSetupCard } from "@/components/admin/AdminMfaSetupCard";
import { QrScannerClient } from "@/components/admin/QrScannerClient";
import { Badge, Card } from "@/components/ui";
import { evaluateAdminAccess } from "@/lib/admin-guard";
import { getSessionUser, isAuthConfigured } from "@/lib/auth";
import { loadPublicEvents } from "@/lib/public-data";
import { canScanEvent } from "@/lib/rbac";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = {
  ...buildPageMetadata({
    title: "QR Check-In Scanner",
    description: "Authorized event-wise QR attendance scanner for TRACES 2027 coordinators.",
    path: "/admin/scanner",
  }),
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function AdminScannerPage() {
  const authReady = isAuthConfigured();
  const user = authReady ? await getSessionUser() : null;
  if (authReady && !user) {
    redirect("/login?next=/admin/scanner");
  }
  const adminEval = evaluateAdminAccess(user, {
    permissionCheck: (roles) => canScanEvent(roles),
    allowPendingMfaSetup: true,
  });
  const mfaRequiredPending = adminEval.ok && !adminEval.user.mfaSatisfied;
  const publicEvents =
    adminEval.ok && !mfaRequiredPending ? await loadPublicEvents() : [];

  return (
    <main className="min-h-[75vh] bg-[var(--bg)] py-12 sm:py-16">
      <div className="mx-auto max-w-6xl space-y-8 px-4 sm:px-8">
        <div>
          <Link
            href="/admin"
            className="inline-flex min-h-10 items-center gap-1.5 text-sm font-semibold text-[var(--blue-text)] hover:underline"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to Admin Console</span>
          </Link>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Badge tone="ink">Event Check-In Desk</Badge>
            <Badge tone="teal">QR &amp; Manual Verification</Badge>
          </div>
          <h1 className="text-display-lg mt-3 text-[var(--text)]">
            Event-Wise QR Check-In Scanner
          </h1>
        </div>

        {!authReady ? (
          <Card accentVar="var(--crimson)" className="p-6">
            <div className="flex items-start gap-3">
              <ShieldAlert className="mt-0.5 h-6 w-6 shrink-0 text-[var(--red)]" aria-hidden="true" />
              <div>
                <h2 className="font-[family-name:var(--font-display)] text-xl font-extrabold text-[var(--text)]">
                  Database &amp; Auth Pending Provisioning
                </h2>
                <p className="mt-2 text-sm text-[var(--text-muted)]">
                  Configure Neon Postgres (`DATABASE_URL`) and `BETTER_AUTH_SECRET` to authenticate
                  coordinators and record live venue attendance.
                </p>
              </div>
            </div>
          </Card>
        ) : !adminEval.ok ? (
          <Card accentVar="var(--crimson)" className="p-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="font-[family-name:var(--font-display)] text-xl font-extrabold text-[var(--text)]">
                  {adminEval.code === "NOT_ALLOWLISTED"
                    ? "Account Not on Staff Allowlist"
                    : "Coordinator Authorisation Required"}
                </h2>
                <p className="mt-1 text-sm text-[var(--text-muted)]">
                  Only allowlisted, signed-in Event Coordinators, Registration Desk staff, or Admins
                  with MFA enabled can record venue attendance.
                </p>
              </div>
              <Link
                href="/login"
                className="inline-flex min-h-11 items-center rounded-[var(--radius-pill)] bg-[var(--blue)] px-5 py-2 text-sm font-bold text-[var(--cream)]"
              >
                Sign In
              </Link>
            </div>
          </Card>
        ) : mfaRequiredPending ? (
          <AdminMfaSetupCard email={adminEval.user.email} />
        ) : (
          <QrScannerClient events={publicEvents} />
        )}
      </div>
    </main>
  );
}
