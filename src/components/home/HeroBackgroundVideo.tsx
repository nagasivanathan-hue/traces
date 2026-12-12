"use client";

import { useEffect, useRef } from "react";

export function HeroBackgroundVideo() {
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
      aria-hidden="true"
      autoPlay
      muted
      loop
      playsInline
      preload="auto"
      poster="/media/hero-poster.webp"
      disablePictureInPicture
      className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center opacity-85"
    >
      <source src="/media/hero-bg.webm" type="video/webm" />
      <source src="/media/hero-bg.mp4" type="video/mp4" />
    </video>
  );
}
