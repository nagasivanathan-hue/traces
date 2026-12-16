"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  ChevronUp,
  Clock,
  ShoppingBag,
  Trash2,
  User,
  Users,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui";
import { MAX_EVENTS_PER_PARTICIPANT, REGISTRATION_FEE_DISPLAY } from "@/config/pricing";
import { siteConfig } from "@/config/site";
import type { EventItem } from "@/data/events";
import {
  evaluateEventRegistrationAvailability,
  formatRemainingUntilClose,
  resolveParticipationMode,
  type ParticipationModeChoice,
} from "@/lib/deadlines";
import { useRegistrationBucket } from "@/lib/registration-bucket";
import { analyzeScheduleConflicts } from "@/lib/shortlist";

export function RegistrationBucketDrawer({
  events,
}: {
  events: EventItem[];
}) {
  const pathname = usePathname();
  const { entries, removeItem, setItemMode, clearBucket } = useRegistrationBucket();
  const [open, setOpen] = useState(false);
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  const bucketItems = useMemo(() => {
    return entries
      .map((entry) => {
        const ev = events.find((e) => e.slug === entry.slug);
        if (!ev) return null;
        const mode: ParticipationModeChoice = resolveParticipationMode(ev, entry.mode);
        const availability = evaluateEventRegistrationAvailability(ev, {
          chosenMode: mode,
          now,
        });
        const category = siteConfig.categories.find((c) => c.slug === ev.categorySlug);
        return { entry, ev, mode, availability, category };
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x));
  }, [entries, events, now]);

  const conflictReport = useMemo(
    () =>
      analyzeScheduleConflicts(
        bucketItems.map((i) => i.ev),
        15
      ),
    [bucketItems]
  );

  // Hide on admin/scanner pages or when empty outside /events & /register
  const isAdminRoute = pathname?.startsWith("/admin");
  const showTrigger =
    !isAdminRoute &&
    (bucketItems.length > 0 || pathname === "/events" || pathname?.startsWith("/events/"));

  if (!showTrigger) return null;

  const remaining = Math.max(0, MAX_EVENTS_PER_PARTICIPANT - bucketItems.length);
  const hasClosed = bucketItems.some((i) => !i.availability.open);

  return (
    <>
      {/* Persistent Trigger Pill (bottom-left above mobile dock / desktop contact pill) */}
      <div className="no-print fixed bottom-[68px] left-3 z-[var(--z-sticky)] sm:bottom-[72px] sm:left-5">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-controls="registration-bucket-drawer"
          data-testid="bucket-drawer-trigger"
          className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius-pill)] border-2 border-[var(--gold)] bg-[var(--surface)] px-4 py-2 text-xs font-extrabold text-[var(--ivory)] shadow-[var(--glow-gold)] transition-transform hover:scale-105"
        >
          <ShoppingBag className="h-4 w-4 text-[var(--gold)]" aria-hidden="true" />
          <span>
            Bucket ({bucketItems.length}/{MAX_EVENTS_PER_PARTICIPANT})
          </span>
          {hasClosed ? (
            <span className="h-2 w-2 rounded-full bg-[var(--rose)]" aria-hidden="true" />
          ) : null}
          <ChevronUp
            className={`h-4 w-4 text-[var(--gold)] transition-transform ${open ? "rotate-180" : ""}`}
            aria-hidden="true"
          />
        </button>
      </div>

      {/* Bottom Sheet / Drawer */}
      {open ? (
        <div
          id="registration-bucket-drawer"
          role="dialog"
          aria-modal="true"
          aria-label="Registration Bucket"
          className="fixed inset-0 z-[var(--z-drawer)] flex items-end justify-center bg-black/65 p-0 backdrop-blur-xs sm:items-center sm:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setOpen(false);
          }}
        >
          <div className="flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-[var(--radius-xl)] border border-[var(--gold)]/45 bg-[var(--surface)] text-[var(--ivory)] shadow-[var(--shadow-4)] sm:rounded-[var(--radius-xl)]">
            <div className="flex items-center justify-between gap-3 border-b border-[var(--border-soft)] bg-[var(--night-deep)] px-5 py-4">
              <div>
                <h2 className="font-[family-name:var(--font-display)] text-lg font-extrabold text-[var(--ivory)]">
                  Registration Bucket
                </h2>
                <p className="font-[family-name:var(--font-mono)] text-xs font-bold text-[var(--gold)]">
                  {bucketItems.length} of {MAX_EVENTS_PER_PARTICIPANT} events selected · {remaining} remaining
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close registration bucket"
                className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[var(--border-soft)] bg-[var(--surface)] text-[var(--ivory)] hover:border-[var(--gold)]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto p-5">
              {conflictReport.conflicts.length > 0 ? (
                <div
                  role="status"
                  className="flex items-start gap-2.5 rounded-[var(--radius-md)] border border-[var(--amber)]/60 bg-[var(--orange-tint)] p-3 text-xs text-[var(--ivory)]"
                >
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--gold)]" aria-hidden="true" />
                  <div>
                    <p className="font-bold text-[var(--gold)]">Time-slot overlap notice</p>
                    <p className="mt-0.5 text-[var(--soft)]">
                      {conflictReport.conflicts.map((c) => c.message).join(" ")}
                    </p>
                  </div>
                </div>
              ) : null}

              {bucketItems.length === 0 ? (
                <div className="rounded-[var(--radius-lg)] border border-dashed border-[var(--border-strong)]/40 bg-[var(--night-deep)]/50 p-6 text-center">
                  <p className="text-sm font-bold text-[var(--ivory)]">Your bucket is empty</p>
                  <p className="mt-1 text-xs text-[var(--soft)]">
                    Add up to {MAX_EVENTS_PER_PARTICIPANT} competitions from Events, all covered by{" "}
                    {REGISTRATION_FEE_DISPLAY}.
                  </p>
                  <Link
                    href="/events"
                    onClick={() => setOpen(false)}
                    className="mt-4 inline-flex min-h-10 items-center gap-1.5 rounded-[var(--radius-pill)] bg-[var(--maroon)] px-4 py-2 text-xs font-extrabold text-[var(--cream)]"
                  >
                    <span>Browse Competitions</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              ) : (
                bucketItems.map(({ ev, mode, availability, category }) => (
                  <div
                    key={ev.slug}
                    className={`rounded-[var(--radius-md)] border p-3.5 ${
                      availability.open
                        ? "border-[var(--border-soft)] bg-[var(--night-deep)]/65"
                        : "border-[var(--rose)]/70 bg-[var(--crimson-tint)]"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge tone="ink">{category?.shortName ?? "Event"}</Badge>
                          {ev.club ? <Badge tone="blue">{ev.club}</Badge> : null}
                          <Badge tone="teal">
                            {mode === "individual" ? (
                              <span className="inline-flex items-center gap-1">
                                <User className="h-3 w-3" aria-hidden="true" />
                                Individual
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1">
                                <Users className="h-3 w-3" aria-hidden="true" />
                                Group ({ev.teamSize.min}–{ev.teamSize.max})
                              </span>
                            )}
                          </Badge>
                        </div>
                        <p className="font-[family-name:var(--font-display)] text-base font-extrabold text-[var(--ivory)]">
                          {ev.title}
                        </p>
                        <p className="text-xs text-[var(--soft)]">
                          Day {ev.day} ({ev.day === 2 ? "24 Jan 2027" : "23 Jan 2027"})
                          {ev.timeDisplay ? ` · ${ev.timeDisplay}` : ""}
                          {ev.venue ? ` · ${ev.venue}` : ""}
                        </p>
                        <p className="flex items-center gap-1 text-[11px] font-semibold text-[var(--gold)]">
                          <Clock className="h-3 w-3" aria-hidden="true" />
                          <span>
                            {availability.open
                              ? `Closes in ${formatRemainingUntilClose(availability.closesAt, now)}`
                              : availability.reason || "Registration closed — remove to continue"}
                          </span>
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => removeItem(ev.slug)}
                        aria-label={`Remove ${ev.title} from bucket`}
                        className="inline-flex min-h-10 min-w-10 shrink-0 items-center justify-center rounded-full border border-[var(--rose)]/40 text-[var(--rose)] hover:bg-[var(--rose)]/15"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>

                    {ev.mode === "both" ? (
                      <div className="mt-2.5 flex items-center gap-2 border-t border-[var(--border-soft)] pt-2 text-xs">
                        <span className="font-bold text-[var(--soft)]">Participation mode:</span>
                        <button
                          type="button"
                          onClick={() => setItemMode(ev.slug, "individual")}
                          className={`rounded-full px-2.5 py-0.5 font-bold ${
                            mode === "individual"
                              ? "bg-[var(--gold)] text-[var(--night)]"
                              : "border border-[var(--border-soft)] text-[var(--soft)]"
                          }`}
                        >
                          Individual
                        </button>
                        <button
                          type="button"
                          onClick={() => setItemMode(ev.slug, "group")}
                          className={`rounded-full px-2.5 py-0.5 font-bold ${
                            mode === "group"
                              ? "bg-[var(--gold)] text-[var(--night)]"
                              : "border border-[var(--border-soft)] text-[var(--soft)]"
                          }`}
                        >
                          Group
                        </button>
                      </div>
                    ) : null}
                  </div>
                ))
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-soft)] bg-[var(--night-deep)] px-5 py-4">
              <div>
                <p className="text-xs text-[var(--soft)]">Flat Registration Fee</p>
                <p className="font-[family-name:var(--font-mono)] text-base font-extrabold text-[var(--gold)]">
                  {REGISTRATION_FEE_DISPLAY}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {bucketItems.length > 0 ? (
                  <button
                    type="button"
                    onClick={clearBucket}
                    className="inline-flex min-h-11 items-center rounded-[var(--radius-pill)] border border-[var(--border-soft)] px-4 py-2 text-xs font-bold text-[var(--soft)] hover:text-[var(--ivory)]"
                  >
                    Clear
                  </button>
                ) : null}
                <Link
                  href="/register"
                  onClick={() => setOpen(false)}
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-[var(--radius-pill)] bg-[var(--maroon)] px-5 py-2 text-xs font-extrabold text-[var(--cream)] hover:bg-[var(--maroon-bright)]"
                >
                  <span>Review &amp; Register</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
