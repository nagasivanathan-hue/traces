"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LogOut, ShieldCheck } from "lucide-react";
import { Badge, Card } from "@/components/ui";
import { cn } from "@/lib/cn";
import type { AuthenticatedParticipantBundle } from "@/lib/participant-session";

const DASHBOARD_TABS = [
  { href: "/dashboard", label: "Overview" },
  { href: "/dashboard/profile", label: "My Profile" },
  { href: "/dashboard/events", label: "My Events" },
  { href: "/dashboard/schedule", label: "My Schedule" },
  { href: "/dashboard/pass", label: "Digital Pass" },
  { href: "/dashboard/achievements", label: "Achievements" },
] as const;

export function DashboardShell({
  bundle,
  children,
}: {
  bundle: AuthenticatedParticipantBundle;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();

  const handleSignOut = async () => {
    await fetch("/api/auth/sign-out", { method: "POST" }).catch(() => null);
    router.push("/login");
    router.refresh();
  };

  return (
    <main className="min-h-[75vh] bg-[var(--bg)] py-10 sm:py-14">
      <div className="mx-auto max-w-6xl space-y-8 px-4 sm:px-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="teal">Participant Dashboard</Badge>
              {bundle.participant ? (
                <Badge tone="magenta">{bundle.participant.participantCode}</Badge>
              ) : null}
            </div>
            <h1 className="text-display-lg mt-3 text-[var(--text)]">
              {bundle.participant
                ? `Welcome, ${bundle.participant.fullName}`
                : "My TRACES Dashboard"}
            </h1>
            {bundle.participant ? (
              <p className="mt-1 text-sm text-[var(--text-muted)]">
                {bundle.participant.collegeName}
                {bundle.participant.department ? ` · ${bundle.participant.department}` : ""}
              </p>
            ) : null}
          </div>

          {bundle.signedIn ? (
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-[var(--radius-pill)] border border-[var(--border-strong)]/20 px-4 py-1.5 text-xs font-bold text-[var(--text)] hover:bg-[var(--blue)] hover:text-white"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Sign Out</span>
            </button>
          ) : null}
        </div>

        {/* Sub-route tabs */}
        <nav
          aria-label="Participant dashboard navigation"
          className="flex flex-wrap gap-2 border-b border-[var(--border-strong)]/12 pb-3"
        >
          {DASHBOARD_TABS.map((tab) => {
            const active = pathname === tab.href;
            return (
              <Link
                key={tab.href}
                href={tab.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "inline-flex min-h-10 items-center rounded-[var(--radius-pill)] px-4 py-1.5 text-sm font-bold transition-colors",
                  active
                    ? "bg-[var(--blue)] text-white"
                    : "bg-[var(--bg-alt)] text-[var(--text)] hover:bg-[var(--raised)]/10"
                )}
              >
                {tab.label}
              </Link>
            );
          })}
        </nav>

        {!bundle.authReady ? (
          <Card accentVar="var(--blue)" className="p-6">
            <h2 className="font-[family-name:var(--font-display)] text-xl font-extrabold text-[var(--text)]">
              Database &amp; Sign-in Pending Provisioning
            </h2>
            <p className="mt-2 text-sm text-[var(--text-muted)]">
              Private participant records load securely once the server database and authentication
              services are connected. You can browse all competitions, plan your schedule with the
              local conflict detector, and use the official registration portal in the meantime.
            </p>
          </Card>
        ) : !bundle.signedIn ? (
          <Card accentVar="var(--purple)" className="p-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="font-[family-name:var(--font-display)] text-xl font-extrabold text-[var(--text)]">
                  Sign in required to access your private records
                </h2>
                <p className="mt-1 text-sm text-[var(--text-muted)]">
                  Sign in with your registered email to view your TRACES27-XXXXX ID, personal
                  schedule, digital QR pass, and achievements.
                </p>
              </div>
              <Link
                href="/login"
                className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius-pill)] bg-[var(--blue)] px-5 py-2 text-sm font-bold text-white"
              >
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                <span>Sign In</span>
              </Link>
            </div>
          </Card>
        ) : (
          children
        )}
      </div>
    </main>
  );
}
