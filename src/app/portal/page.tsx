import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Calendar, QrCode, ShieldCheck, Ticket } from "lucide-react";
import { Badge, Card } from "@/components/ui";
import { siteConfig } from "@/config/site";
import { getSessionUser, isAuthConfigured } from "@/lib/auth";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Participant Portal",
  description: `Participant pass status, saved events shortlist, and competition schedule for ${siteConfig.name} 2027.`,
  path: "/portal",
});

export const dynamic = "force-dynamic";

export default async function ParticipantPortalPage() {
  const authReady = isAuthConfigured();
  const user = authReady ? await getSessionUser() : null;

  return (
    <main className="min-h-[70vh] bg-[var(--bg)] py-12 sm:py-16">
      <div className="mx-auto max-w-5xl space-y-10 px-4 sm:px-8">
        <div>
          <Badge tone="teal">My TRACES Portal</Badge>
          <h1 className="text-display-lg mt-4 text-[var(--text)]">
            Participant Dashboard
          </h1>
          <p className="mt-2 text-base text-[var(--text-muted)] sm:text-lg">
            Manage your saved events, personal schedule, digital festival pass, and entry status.
          </p>
        </div>

        <div className="grid gap-5 md:grid-cols-2">
          <Card accentVar="var(--blue)" className="p-6">
            <div className="flex items-center gap-2 text-[var(--blue-text)]">
              <QrCode className="h-5 w-5" aria-hidden="true" />
              <h2 className="font-[family-name:var(--font-display)] text-xl font-extrabold text-[var(--text)]">
                Digital Festival Pass
              </h2>
            </div>
            {user ? (
              <p className="mt-3 text-sm text-[var(--text-muted)]">
                Signed in as <strong>{user.email}</strong>. Verified passes and QR tokens sync here
                once payment confirmation is approved by the finance desk.
              </p>
            ) : (
              <p className="mt-3 text-sm text-[var(--text-muted)]">
                {authReady
                  ? "Sign in with your registered participant email to download your signed QR entry pass."
                  : "Online pass accounts activate alongside database sign-in; use the official Registration link and keep your confirmation email for check-in."}
              </p>
            )}
          </Card>

          <Card accentVar="var(--magenta)" className="p-6">
            <div className="flex items-center gap-2 text-[var(--magenta-text)]">
              <Calendar className="h-5 w-5" aria-hidden="true" />
              <h2 className="font-[family-name:var(--font-display)] text-xl font-extrabold text-[var(--text)]">
                My Shortlist &amp; Timetable
              </h2>
            </div>
            <p className="mt-3 text-sm text-[var(--text-muted)]">
              Bookmark competitions on the Events page to detect Day 1 / Day 2 time clashes and
              filter your personal schedule automatically.
            </p>
            <div className="mt-4 flex flex-wrap gap-3">
              <Link
                href="/events"
                className="inline-flex min-h-10 items-center gap-1.5 text-sm font-bold text-[var(--blue-text)] hover:underline"
              >
                <span>Open Events</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/schedule"
                className="inline-flex min-h-10 items-center gap-1.5 text-sm font-bold text-[var(--text)] hover:underline"
              >
                <span>Personal Schedule</span>
              </Link>
            </div>
          </Card>
        </div>

        <Card className="bg-[var(--bg-alt)] p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <Ticket className="mt-0.5 h-5 w-5 shrink-0 text-[var(--gold)]" aria-hidden="true" />
              <div>
                <h2 className="font-[family-name:var(--font-display)] text-lg font-extrabold text-[var(--text)]">
                  Need check-in help or certificate updates?
                </h2>
                <p className="mt-1 text-sm text-[var(--text-muted)]">
                  Visit the College Entrance check-in desk on Day 1 from 08:30 AM with a valid
                  college ID card.
                </p>
              </div>
            </div>
            <Link
              href="/contact"
              className="inline-flex min-h-11 items-center gap-1.5 rounded-[var(--radius-pill)] bg-[var(--blue)] px-5 py-2 text-sm font-semibold text-white"
            >
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              <span>Contact Help Desk</span>
            </Link>
          </div>
        </Card>
      </div>
    </main>
  );
}
