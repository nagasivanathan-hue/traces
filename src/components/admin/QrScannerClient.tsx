"use client";

import { useEffect, useRef, useState } from "react";
import { AlertTriangle, Camera, CameraOff, CheckCircle2, QrCode, XCircle } from "lucide-react";
import { Badge, Card, Input, useToast } from "@/components/ui";
import type { EventItem } from "@/data/events";

interface ScanOutcome {
  status: "success" | "warning" | "error";
  message: string;
  participant?: {
    participantCode: string;
    fullName: string;
    collegeName: string;
  };
  timestamp: string;
}

export function QrScannerClient({ events }: { events: EventItem[] }) {
  const { pushToast } = useToast();
  const [checkType, setCheckType] = useState<"event_reporting" | "campus_gate" | "proshow_gate">(
    "event_reporting"
  );
  const [eventSlug, setEventSlug] = useState(events[0]?.slug ?? "");
  const [manualCode, setManualCode] = useState("");
  const [cameraActive, setCameraActive] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [history, setHistory] = useState<ScanOutcome[]>([]);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const lastScannedRef = useRef<string>("");

  const submitCheckIn = async (payload: {
    token?: string;
    participantCode?: string;
    checkInMethod: "qr" | "manual";
  }) => {
    setSubmitting(true);
    try {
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
        message?: string;
        error?: string;
        participant?: {
          participantCode: string;
          fullName: string;
          collegeName: string;
        };
      };
      const outcome: ScanOutcome = {
        status: json.status ?? (res.ok ? "success" : "error"),
        message: json.message ?? json.error ?? "Check-in processed.",
        participant: json.participant,
        timestamp: new Date().toLocaleTimeString(),
      };
      setHistory((prev) => [outcome, ...prev].slice(0, 12));
      pushToast(outcome.message, outcome.status === "success" ? "success" : "error");
    } catch {
      pushToast("Network error during attendance check-in.", "error");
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
        pushToast("Camera unavailable or permission denied. Use manual ID backup.", "error");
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

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <div className="space-y-6 lg:col-span-7">
        <Card accentVar="var(--blue)" className="space-y-4 p-6">
          <h2 className="font-[family-name:var(--font-display)] text-xl font-extrabold text-[var(--ink)]">
            1. Check-In Configuration
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1.5 block text-xs font-bold text-[var(--muted)] uppercase">
                Check-In Gate / Mode
              </span>
              <select
                value={checkType}
                onChange={(e) =>
                  setCheckType(
                    e.target.value as "event_reporting" | "campus_gate" | "proshow_gate"
                  )
                }
                className="min-h-11 w-full rounded-[var(--radius-md)] border border-[var(--ink)]/20 bg-[var(--ivory)] px-3 py-2 text-sm font-semibold text-[var(--ink)]"
              >
                <option value="event_reporting">Event Venue Reporting</option>
                <option value="campus_gate">Main Campus Gate</option>
                <option value="proshow_gate">Proshow / Evening Entry</option>
              </select>
            </label>

            {checkType === "event_reporting" ? (
              <label className="block">
                <span className="mb-1.5 block text-xs font-bold text-[var(--muted)] uppercase">
                  Assigned Competition
                </span>
                <select
                  value={eventSlug}
                  onChange={(e) => setEventSlug(e.target.value)}
                  className="min-h-11 w-full rounded-[var(--radius-md)] border border-[var(--ink)]/20 bg-[var(--ivory)] px-3 py-2 text-sm font-semibold text-[var(--ink)]"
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
              <QrCode className="h-5 w-5 text-[var(--magenta-deep)]" aria-hidden="true" />
              <h2 className="font-[family-name:var(--font-display)] text-xl font-extrabold text-[var(--ink)]">
                2. Camera QR Scanner
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setCameraActive((v) => !v)}
              className="inline-flex min-h-10 items-center gap-2 rounded-[var(--radius-pill)] bg-[var(--ink)] px-4 py-1.5 text-xs font-bold text-[var(--ivory)]"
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
            <div className="overflow-hidden rounded-[var(--radius-md)] border border-[var(--ink)]/20 bg-black">
              <video ref={videoRef} playsInline muted className="aspect-video w-full object-cover" />
              <canvas ref={canvasRef} className="hidden" />
            </div>
          ) : (
            <p className="rounded-[var(--radius-md)] bg-[var(--paper)] p-4 text-xs text-[var(--muted)]">
              Tap &quot;Start Camera&quot; to scan participant digital QR passes automatically, or
              use manual Participant ID entry below.
            </p>
          )}

          <form onSubmit={handleManualSubmit} className="flex flex-wrap items-end gap-3 border-t border-[var(--ink)]/10 pt-4">
            <div className="min-w-[14rem] flex-1">
              <Input
                label="Manual Participant ID Backup"
                placeholder="TRACES27-00001"
                value={manualCode}
                onChange={(e) => setManualCode(e.target.value)}
              />
            </div>
            <button
              type="submit"
              disabled={submitting || !manualCode.trim()}
              className="inline-flex min-h-11 items-center rounded-[var(--radius-pill)] bg-[var(--blue)] px-5 py-2 text-sm font-bold text-[var(--ivory)] disabled:opacity-50"
            >
              <span>{submitting ? "Verifying…" : "Verify & Check In"}</span>
            </button>
          </form>
        </Card>
      </div>

      <Card className="p-6 lg:col-span-5">
        <h2 className="font-[family-name:var(--font-display)] text-xl font-extrabold text-[var(--ink)]">
          Live Scan Results
        </h2>
        {history.length === 0 ? (
          <p className="mt-3 text-sm text-[var(--muted)]">
            Verified check-ins, duplicate alerts, and unregistered rejections will stream here.
          </p>
        ) : (
          <ul className="mt-4 space-y-3">
            {history.map((item, idx) => (
              <li
                key={idx}
                className="rounded-[var(--radius-md)] border border-[var(--ink)]/12 bg-[var(--paper)] p-3 text-sm"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 font-bold">
                    {item.status === "success" ? (
                      <CheckCircle2 className="h-4 w-4 text-[var(--teal)]" aria-hidden="true" />
                    ) : item.status === "warning" ? (
                      <AlertTriangle className="h-4 w-4 text-[var(--orange-deep)]" aria-hidden="true" />
                    ) : (
                      <XCircle className="h-4 w-4 text-[var(--crimson-deep)]" aria-hidden="true" />
                    )}
                    <span>{item.message}</span>
                  </span>
                  <Badge tone="paper">{item.timestamp}</Badge>
                </div>
                {item.participant ? (
                  <p className="mt-1 text-xs text-[var(--muted)]">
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
  );
}
