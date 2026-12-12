"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/cn";

/**
 * Tracks whether the opening hero video has already played during the current
 * browser document lifecycle. Resets naturally on every fresh page open or
 * browser reload, while staying true across client-side SPA navigations.
 */
let hasPlayedThisDocumentLoad = false;

export function HeroBackgroundVideo({ className }: { className?: string }) {
  const [phase, setPhase] = useState<"playing" | "exiting" | "done">(() =>
    hasPlayedThisDocumentLoad ? "done" : "playing"
  );
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const wrapperRef = useRef<HTMLDivElement | null>(null);

  const dismiss = useCallback(() => {
    setPhase((prev) => (prev === "playing" ? "exiting" : prev));
  }, []);

  useEffect(() => {
    if (phase !== "playing") return;
    hasPlayedThisDocumentLoad = true;

    if (
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
    ) {
      queueMicrotask(() => setPhase("done"));
      return;
    }

    const video = videoRef.current;
    if (video) {
      video.muted = true;
      video.defaultMuted = true;
      void video.play().catch(() => {});
    }

    // Fallback auto-dismiss slightly after the 7s clip duration in case playback stalls
    const fallbackTimer = window.setTimeout(dismiss, 8500);
    return () => window.clearTimeout(fallbackTimer);
  }, [phase, dismiss]);

  useEffect(() => {
    if (phase !== "exiting") return;
    const t = window.setTimeout(() => setPhase("done"), 650);
    return () => window.clearTimeout(t);
  }, [phase]);

  if (phase === "done") {
    return null;
  }

  return (
    <div
      ref={wrapperRef}
      data-hero-opening-video={phase}
      className={cn(
        "relative w-full overflow-hidden bg-[#090505] transition-all duration-[650ms] ease-out motion-reduce:transition-none",
        phase === "exiting"
          ? "pointer-events-none max-h-0 opacity-0"
          : "max-h-[calc(100svh-5.5rem)] opacity-100"
      )}
    >
      <div className="relative mx-auto aspect-video w-full max-h-[calc(100svh-5.5rem)] overflow-hidden">
        <video
          ref={videoRef}
          aria-label="TRACES 2027 Opening Hero Video"
          autoPlay
          muted
          playsInline
          preload="auto"
          poster="/media/hero-poster.webp"
          disablePictureInPicture
          onEnded={dismiss}
          className={cn("h-full w-full object-contain object-center", className)}
        >
          <source src="/media/hero-bg.webm" type="video/webm" />
          <source src="/media/hero-bg.mp4" type="video/mp4" />
        </video>

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[var(--night)] to-transparent"
        />

        <button
          type="button"
          onClick={dismiss}
          className="absolute right-4 bottom-4 z-10 inline-flex min-h-11 items-center gap-1.5 rounded-[var(--radius-pill)] border border-[var(--ivory)]/40 bg-[var(--night)]/80 px-4 py-2 text-xs font-bold tracking-wider text-[var(--ivory)] uppercase backdrop-blur-sm transition-colors hover:border-[var(--gold)] hover:text-[var(--gold)]"
        >
          <span>Skip</span>
          <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
