"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/cn";

export function HeroBackgroundVideo({ className }: { className?: string }) {
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = true;
    video.defaultMuted = true;
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      video.pause();
    } else {
      void video.play().catch(() => {});
    }
  }, []);

  return (
    <video
      ref={videoRef}
      aria-label="TRACES 2027 Hero Showcase Video"
      autoPlay
      muted
      loop
      playsInline
      preload="auto"
      poster="/media/hero-poster.webp"
      disablePictureInPicture
      className={cn("h-full w-full object-contain object-center", className)}
    >
      <source src="/media/hero-bg.webm" type="video/webm" />
      <source src="/media/hero-bg.mp4" type="video/mp4" />
    </video>
  );
}
