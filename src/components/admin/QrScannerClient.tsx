"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  Camera,
  CameraOff,
  CheckCircle2,
  CloudOff,
  DownloadCloud,
  QrCode,
  RefreshCw,
  Search,
  Wifi,
  XCircle,
} from "lucide-react";
import { Badge, Card, Input, useToast } from "@/components/ui";
import type { EventItem } from "@/data/events";
import {
  enqueueOfflineCheckIn,
  evaluateOfflineCheckIn,
  loadScannerOfflineStateFromIdb,
  type OfflineCheckInQueueItem,
  removeOfflineQueueItem,
  saveRosterSnapshotToIdb,
  type ScannerRosterEntry,
} from "@/lib/scanner-offline";

interface ScanOutcome {
  status: "success" | "warning" | "error";
  badge: "VALID" | "ALREADY CHECKED-IN" | "INVALID";
  message: string;
  participant?: {
    participantCode: string;
    fullName: string;
    collegeName: string;
  };
  offlineQueued?: boolean;
  timestamp: string;
}

export function QrScannerClient({ events }: { events: EventItem[] }) {
  const { pushToast } = useToast();
  const [checkType, setCheckType] = useState<"event_reporting" | "campus_gate" | "proshow_gate">(
    "event_reporting"
  );
  const [eventSlug, setEventSlug] = useState(events[0]?.slug ?? "");
  const [manualCode, setManualCode] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [cameraActive, setCameraActive] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [history, setHistory] = useState<ScanOutcome[]>([]);

  const [isOnline, setIsOnline] = useState(true);
  const [rosterEntries, setRosterEntries] = useState<ScannerRosterEntry[]>([]);
  const [syncedAtIso, setSyncedAtIso] = useState<string | null>(null);
  const [offlineQueue, setOfflineQueue] = useState<OfflineCheckInQueueItem[]>([]);
  const [syncingRoster, setSyncingRoster] = useState(false);
  const [flushingQueue, setFlushingQueue] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const lastScannedRef = useRef<string>("");

  const refreshIdbState = useCallback(async () => {
    try {
      const state = await loadScannerOfflineStateFromIdb();
      setRosterEntries(state.entries);
      setSyncedAtIso(state.syncedAtIso);
      setOfflineQueue(state.queue);
    } catch {
      // IndexedDB unavailable in restricted environments
    }
  }, []);

  const syncRosterSnapshot = useCallback(async () => {
    setSyncingRoster(true);
    try {
      const res = await fetch("/api/scanner/roster");
      if (!res.ok) {
        pushToast("Sign in as coordinator/admin to sync roster snapshot.", "error");
        return;
      }
      const json = (await res.json()) as {
        syncedAtIso: string;
        entries: ScannerRosterEntry[];
      };
      await saveRosterSnapshotToIdb(json.entries, json.syncedAtIso);
      setRosterEntries(json.entries);
      setSyncedAtIso(json.syncedAtIso);
      pushToast(`Synced ${json.entries.length} participant records to IndexedDB.`, "success");
    } catch {
      pushToast("Offline: could not download fresh roster snapshot.", "error");
    } finally {
      setSyncingRoster(false);
    }
  }, [pushToast]);

  const flushQueue = useCallback(async () => {
    if (offlineQueue.length === 0) return;
    setFlushingQueue(true);
    let synced = 0;
    try {
      for (const item of offlineQueue) {
        const res = await fetch("/api/scanner/verify", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            participantCode: item.participantCode,
            checkType: item.checkType,
            eventSlug: item.eventSlug,
            checkInMethod: item.checkInMethod,
          }),
        });
        if (res.ok || res.status === 409) {
          await removeOfflineQueueItem(item.id);
          synced += 1;
        }
      }
      await refreshIdbState();
      if (synced > 0) {
        pushToast(`Synced ${synced} offline check-in(s) cleanly.`, "success");
      }
    } catch {
      pushToast("Still offline — queued check-ins remain safely in IndexedDB.", "warning");
    } finally {
      setFlushingQueue(false);
    }
  }, [offlineQueue, pushToast, refreshIdbState]);

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      setIsOnline(typeof navigator !== "undefined" ? navigator.onLine : true);
      void refreshIdbState();
    });

    const handleOnline = () => {
      setIsOnline(true);
      void flushQueue();
    };
    const handleOffline = () => setIsOnline(false);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      active = false;
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, [flushQueue, refreshIdbState]);

  const recordOfflineResult = async (codeOrId: string, checkInMethod: "qr" | "manual") => {
    const ev = evaluateOfflineCheckIn({
      entries: rosterEntries,
      codeOrId,
      checkType,
      eventSlug: checkType === "event_reporting" ? eventSlug : undefined,
    });

    if (ev.valid && !ev.duplicate && ev.participant) {
      const item: OfflineCheckInQueueItem = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        participantCode: ev.participant.participantCode,
        checkType,
        eventSlug: checkType === "event_reporting" ? eventSlug : undefined,
        checkInMethod,
        queuedAtIso: new Date().toISOString(),
      };
      await enqueueOfflineCheckIn(item);
      await refreshIdbState();
    }

    const badge: ScanOutcome["badge"] =
      ev.status === "success" ? "VALID" : ev.status === "warning" ? "ALREADY CHECKED-IN" : "INVALID";
    const outcome: ScanOutcome = {
      status: ev.status,
      badge,
      message: ev.message,
      participant: ev.participant,
      offlineQueued: ev.valid && !ev.duplicate,
      timestamp: new Date().toLocaleTimeString(),
    };
    setHistory((prev) => [outcome, ...prev].slice(0, 15));
    pushToast(ev.message, ev.status === "success" ? "success" : "error");
  };

  const submitCheckIn = async (payload: {
    token?: string;
    participantCode?: string;
    checkInMethod: "qr" | "manual";
  }) => {
    setSubmitting(true);
    try {
      if (!isOnline && payload.participantCode) {
        await recordOfflineResult(payload.participantCode, payload.checkInMethod);
        return;
      }

      const res = await fetch("/api/scanner/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...payload,
          checkType,
          eventSlug: checkType === "event_reporting" ? eventSlug : undefined,
        }),
      });
      const json = (await res.json()) as {
        status?: "success" | "warning" | "error";
        duplicate?: boolean;
        message?: string;
        error?: string;
        participant?: {
          participantCode: string;
          fullName: string;
          collegeName: string;
        };
      };
      const status = json.status ?? (res.ok ? "success" : "error");
      const badge: ScanOutcome["badge"] =
        status === "success"
          ? "VALID"
          : status === "warning" || json.duplicate
            ? "ALREADY CHECKED-IN"
            : "INVALID";

      const outcome: ScanOutcome = {
        status,
        badge,
        message: json.message ?? json.error ?? "Check-in processed.",
        participant: json.participant,
        timestamp: new Date().toLocaleTimeString(),
      };
      setHistory((prev) => [outcome, ...prev].slice(0, 15));
      pushToast(outcome.message, status === "success" ? "success" : "error");
    } catch {
      if (payload.participantCode && rosterEntries.length > 0) {
        await recordOfflineResult(payload.participantCode, payload.checkInMethod);
      } else {
        pushToast("Offline & no cached roster found — sync roster before disconnecting.", "error");
      }
    } finally {
      setSubmitting(false);
    }
  };

  useEffect(() => {
    if (!cameraActive) return;
    let cancelled = false;
    let stream: MediaStream | null = null;
    let rafId = 0;

    async function startCamera() {
      try {
        const jsQR = (await import("jsqr")).default;
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "environment" },
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }

        const scanFrame = () => {
          if (cancelled) return;
          const video = videoRef.current;
          const canvas = canvasRef.current;
          if (video && canvas && video.readyState === video.HAVE_ENOUGH_DATA) {
            canvas.width = video.videoWidth;
            canvas.height = video.videoHeight;
            const ctx = canvas.getContext("2d");
            if (ctx) {
              ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
              const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
              const decoded = jsQR(imgData.data, imgData.width, imgData.height);
              if (decoded?.data && decoded.data !== lastScannedRef.current) {
                lastScannedRef.current = decoded.data;
                void submitCheckIn({ token: decoded.data, checkInMethod: "qr" });
                setTimeout(() => {
                  lastScannedRef.current = "";
                }, 3000);
              }
            }
          }
          rafId = requestAnimationFrame(scanFrame);
        };
        rafId = requestAnimationFrame(scanFrame);
      } catch {
        pushToast("Camera unavailable or permission denied. Use ID search below.", "error");
        setCameraActive(false);
      }
    }

    void startCamera();

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      if (stream) {
        stream.getTracks().forEach((t) => t.stop());
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cameraActive]);

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualCode.trim()) return;
    void submitCheckIn({ participantCode: manualCode.trim(), checkInMethod: "manual" });
  };

  const filteredRoster = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return rosterEntries
      .filter(
        (r) =>
          r.participantCode.toLowerCase().includes(q) ||
          (r.publicId ?? "").toLowerCase().includes(q) ||
          r.fullName.toLowerCase().includes(q) ||
          r.collegeName.toLowerCase().includes(q)
      )
      .slice(0, 8);
  }, [rosterEntries, searchQuery]);

  const latestOutcome = history[0] ?? null;

  return (
    <div className="space-y-6">
      {/* Offline Resilience & Roster Pre-Sync Bar */}
      <Card accentVar={isOnline ? "var(--teal)" : "var(--orange)"} className="flex flex-wrap items-center justify-between gap-4 p-4 sm:p-5">
        <div className="flex flex-wrap items-center gap-3">
          <Badge tone={isOnline ? "teal" : "gold"}>
            {isOnline ? (
              <span className="inline-flex items-center gap-1">
                <Wifi className="h-3.5 w-3.5" aria-hidden="true" /> Online Mode
              </span>
            ) : (
              <span className="inline-flex items-center gap-1">
                <CloudOff className="h-3.5 w-3.5" aria-hidden="true" /> Offline Mode (IndexedDB)
              </span>
            )}
          </Badge>
          <span className="text-xs font-semibold text-[var(--text-muted)]">
            Cached Roster: <strong className="text-[var(--text)]">{rosterEntries.length}</strong>{" "}
            {syncedAtIso ? `· Synced ${new Date(syncedAtIso).toLocaleTimeString()}` : "· Not synced yet"}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={syncingRoster}
            onClick={syncRosterSnapshot}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-[var(--radius-pill)] border border-[var(--border-strong)]/20 bg-[var(--surface-card)] px-4 py-1.5 text-xs font-bold text-[var(--text)] disabled:opacity-50"
          >
            <DownloadCloud className="h-4 w-4 text-[var(--blue-text)]" aria-hidden="true" />
            <span>{syncingRoster ? "Syncing Roster…" : "Pre-sync Roster to Device"}</span>
          </button>

          {offlineQueue.length > 0 ? (
            <button
              type="button"
              disabled={flushingQueue || !isOnline}
              onClick={flushQueue}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-[var(--radius-pill)] bg-[linear-gradient(135deg,#FF2D9B,#FF8A1F,#FFC62E)] px-4 py-1.5 text-xs font-bold text-[var(--night)] font-extrabold disabled:opacity-50"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Sync {offlineQueue.length} Queued Check-In(s)</span>
            </button>
          ) : null}
        </div>
      </Card>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <Card accentVar="var(--blue)" className="space-y-4 p-6">
            <h2 className="font-[family-name:var(--font-display)] text-xl font-extrabold text-[var(--text)]">
              1. Check-In Gate &amp; Competition
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1.5 block text-xs font-bold text-[var(--text-muted)] uppercase">
                  Check-In Gate / Mode
                </span>
                <select
                  value={checkType}
                  onChange={(e) =>
                    setCheckType(
                      e.target.value as "event_reporting" | "campus_gate" | "proshow_gate"
                    )
                  }
                  className="min-h-11 w-full rounded-[var(--radius-md)] border border-[var(--border-strong)]/20 bg-[var(--bg)] px-3 py-2 text-sm font-semibold text-[var(--text)]"
                >
                  <option value="event_reporting">Event Venue Reporting</option>
                  <option value="campus_gate">Main Campus Gate</option>
                  <option value="proshow_gate">Proshow / Evening Entry</option>
                </select>
              </label>

              {checkType === "event_reporting" ? (
                <label className="block">
                  <span className="mb-1.5 block text-xs font-bold text-[var(--text-muted)] uppercase">
                    Assigned Competition
                  </span>
                  <select
                    value={eventSlug}
                    onChange={(e) => setEventSlug(e.target.value)}
                    className="min-h-11 w-full rounded-[var(--radius-md)] border border-[var(--border-strong)]/20 bg-[var(--bg)] px-3 py-2 text-sm font-semibold text-[var(--text)]"
                  >
                    {events.map((ev) => (
                      <option key={ev.slug} value={ev.slug}>
                        {ev.title} (Day {ev.day})
                      </option>
                    ))}
                  </select>
                </label>
              ) : null}
            </div>
          </Card>

          <Card className="space-y-4 p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <QrCode className="h-5 w-5 text-[var(--magenta-text)]" aria-hidden="true" />
                <h2 className="font-[family-name:var(--font-display)] text-xl font-extrabold text-[var(--text)]">
                  2. ID Search &amp; Camera QR Check-In
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setCameraActive((v) => !v)}
                className="inline-flex min-h-10 items-center gap-2 rounded-[var(--radius-pill)] bg-[var(--blue)] px-4 py-1.5 text-xs font-bold text-white"
              >
                {cameraActive ? (
                  <>
                    <CameraOff className="h-4 w-4" aria-hidden="true" />
                    <span>Stop Camera</span>
                  </>
                ) : (
                  <>
                    <Camera className="h-4 w-4" aria-hidden="true" />
                    <span>Start Camera</span>
                  </>
                )}
              </button>
            </div>

            {cameraActive ? (
              <div className="overflow-hidden rounded-[var(--radius-md)] border border-[var(--border-strong)]/20 bg-black">
                <video ref={videoRef} playsInline muted className="aspect-video w-full object-cover" />
                <canvas ref={canvasRef} className="hidden" />
              </div>
            ) : (
              <p className="rounded-[var(--radius-md)] bg-[var(--bg-alt)] p-4 text-xs text-[var(--text-muted)]">
                Enter any <strong className="text-[var(--text)]">TRACESTONE_27_XXXXXXXX</strong> or{" "}
                <strong className="text-[var(--text)]">TRACES27-XXXXX</strong> Participant ID below,
                search the pre-synced roster, or tap Start Camera for QR verification.
              </p>
            )}

            <form
              onSubmit={handleManualSubmit}
              className="flex flex-wrap items-end gap-3 border-t border-[var(--border-strong)]/10 pt-4"
            >
              <div className="min-w-[14rem] flex-1">
                <Input
                  label="Participant ID Verification"
                  placeholder="TRACESTONE_27_12345678 or TRACES27-00001"
                  value={manualCode}
                  onChange={(e) => setManualCode(e.target.value)}
                />
              </div>
              <button
                type="submit"
                disabled={submitting || !manualCode.trim()}
                className="inline-flex min-h-11 items-center rounded-[var(--radius-pill)] bg-[var(--blue)] px-5 py-2 text-sm font-bold text-white disabled:opacity-50"
              >
                <span>{submitting ? "Verifying…" : "Verify & Check In"}</span>
              </button>
            </form>

            {rosterEntries.length > 0 ? (
              <div className="space-y-2 border-t border-[var(--border-strong)]/10 pt-4">
                <div className="relative">
                  <Input
                    label="Quick Offline Roster Search (ID, Name, or College)"
                    placeholder="Type name or ID from pre-synced roster…"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>
                {filteredRoster.length > 0 ? (
                  <ul className="space-y-1.5 text-xs">
                    {filteredRoster.map((entry) => (
                      <li
                        key={entry.participantId}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-md)] border border-[var(--border-strong)]/12 bg-[var(--bg-alt)] px-3 py-2"
                      >
                        <div>
                          <p className="font-bold text-[var(--text)]">
                            {entry.fullName} ·{" "}
                            <span className="font-mono text-[var(--blue-text)]">
                              {entry.publicId || entry.participantCode}
                            </span>
                          </p>
                          <p className="text-[var(--text-muted)]">{entry.collegeName}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            submitCheckIn({
                              participantCode: entry.publicId || entry.participantCode,
                              checkInMethod: "manual",
                            })
                          }
                          className="inline-flex min-h-9 items-center gap-1 rounded-[var(--radius-pill)] bg-[var(--blue)] px-3 py-1 text-xs font-bold text-white"
                        >
                          <Search className="h-3 w-3" aria-hidden="true" />
                          <span>Check In</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>
            ) : null}
          </Card>
        </div>

        <Card className="space-y-4 p-6 lg:col-span-5">
          <h2 className="font-[family-name:var(--font-display)] text-xl font-extrabold text-[var(--text)]">
            Live Scan Feedback
          </h2>

          {latestOutcome ? (
            <div
              role="status"
              aria-live="polite"
              className={
                latestOutcome.badge === "VALID"
                  ? "rounded-[var(--radius-md)] border-2 border-[var(--teal-deep)] bg-[var(--teal-tint)] p-4 text-[var(--text)]"
                  : latestOutcome.badge === "ALREADY CHECKED-IN"
                    ? "rounded-[var(--radius-md)] border-2 border-[var(--orange)] bg-[var(--gold-tint)] p-4 text-[var(--text)]"
                    : "rounded-[var(--radius-md)] border-2 border-[var(--crimson)] bg-[var(--crimson-tint)] p-4 text-[var(--text)]"
              }
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-sm font-extrabold">{latestOutcome.badge}</span>
                {latestOutcome.offlineQueued ? (
                  <Badge tone="gold">Queued Offline</Badge>
                ) : (
                  <Badge tone="paper">{latestOutcome.timestamp}</Badge>
                )}
              </div>
              <p className="mt-1 text-sm font-semibold">{latestOutcome.message}</p>
              {latestOutcome.participant ? (
                <p className="mt-1 text-xs text-[var(--text-muted)]">
                  {latestOutcome.participant.participantCode} ·{" "}
                  {latestOutcome.participant.fullName} ({latestOutcome.participant.collegeName})
                </p>
              ) : null}
            </div>
          ) : null}

          {history.length === 0 ? (
            <p className="mt-3 text-sm text-[var(--text-muted)]">
              Verified check-ins, duplicate alerts, and invalid IDs will appear here with instant
              VALID / ALREADY CHECKED-IN / INVALID badges.
            </p>
          ) : (
            <ul className="space-y-3">
              {history.map((item, idx) => (
                <li
                  key={idx}
                  className="rounded-[var(--radius-md)] border border-[var(--border-strong)]/12 bg-[var(--bg-alt)] p-3 text-sm"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 font-bold">
                      {item.status === "success" ? (
                        <CheckCircle2 className="h-4 w-4 text-[var(--aqua)]" aria-hidden="true" />
                      ) : item.status === "warning" ? (
                        <AlertTriangle className="h-4 w-4 text-[var(--orange)]" aria-hidden="true" />
                      ) : (
                        <XCircle className="h-4 w-4 text-[var(--red)]" aria-hidden="true" />
                      )}
                      <span>{item.badge}</span>
                    </span>
                    <Badge tone="paper">{item.timestamp}</Badge>
                  </div>
                  <p className="mt-1 text-xs text-[var(--text)]">{item.message}</p>
                  {item.participant ? (
                    <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                      {item.participant.participantCode} · {item.participant.fullName} (
                      {item.participant.collegeName})
                    </p>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
