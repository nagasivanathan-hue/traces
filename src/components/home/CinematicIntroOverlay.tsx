"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { Sparkles, Volume2, VolumeX, X } from "lucide-react";
import { Mascot } from "@/components/graphics";
import { mascotConfig } from "@/config/mascot";
import { siteConfig } from "@/config/site";
import { LION_PALETTE } from "@/lib/contrast";
import { INTRO_STORAGE_KEY } from "./introUtils";

interface Ember {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
  hue: string;
}

const MAX_INTRO_EMBERS = 20;

export function CinematicIntroOverlay({
  onComplete,
}: {
  onComplete: () => void;
}) {
  const [secondsLeft, setSecondsLeft] = useState(5);
  const [exiting, setExiting] = useState(false);
  const [audioOn, setAudioOn] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const gainRef = useRef<GainNode | null>(null);

  const finish = useCallback(() => {
    setExiting(true);
    try {
      sessionStorage.setItem(INTRO_STORAGE_KEY, "1");
    } catch {
      // ignore storage errors
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    window.setTimeout(() => {
      onComplete();
    }, 600);
  }, [onComplete]);

  // 05 -> 04 -> 03 -> 02 -> 01 over 5 seconds
  useEffect(() => {
    const start = performance.now();
    const interval = window.setInterval(() => {
      const elapsed = Math.floor((performance.now() - start) / 1000);
      const next = Math.max(0, 5 - elapsed);
      if (next <= 0) {
        window.clearInterval(interval);
        finish();
      } else {
        setSecondsLeft(next);
      }
    }, 200);
    return () => window.clearInterval(interval);
  }, [finish]);

  // Escape / Enter skip
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" || e.key === "Enter") {
        e.preventDefault();
        finish();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [finish]);

  // Capped ember canvas (<= 20 embers) paused when tab is hidden
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const palette = [
      LION_PALETTE.gold,
      LION_PALETTE.amber,
      LION_PALETTE.maroonBright,
      LION_PALETTE.cream,
    ];
    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener("resize", resize);

    const embers: Ember[] = Array.from({ length: MAX_INTRO_EMBERS }, (_, i) => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      vx: (Math.random() - 0.5) * 0.4,
      vy: -(0.35 + Math.random() * 0.8),
      radius: 1.5 + Math.random() * 2.2,
      alpha: 0.3 + Math.random() * 0.5,
      hue: palette[i % palette.length]!,
    }));

    let raf = 0;
    const draw = () => {
      if (!document.hidden) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        for (const p of embers) {
          p.x += p.vx;
          p.y += p.vy;
          if (p.y < -12) {
            p.y = canvas.height + 12;
            p.x = Math.random() * canvas.width;
          }
          ctx.globalAlpha = p.alpha;
          ctx.fillStyle = p.hue;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }, []);

  // Opt-in ambient drone strictly after explicit user click
  const toggleAudio = () => {
    if (!audioOn) {
      try {
        const AudioCtor =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        const ctx = new AudioCtor();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.value = 110;
        gain.gain.value = 0.04;
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        audioCtxRef.current = ctx;
        gainRef.current = gain;
        setAudioOn(true);
      } catch {
        setAudioOn(false);
      }
    } else {
      if (gainRef.current && audioCtxRef.current) {
        audioCtxRef.current.close().catch(() => {});
        audioCtxRef.current = null;
        gainRef.current = null;
      }
      setAudioOn(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="TRACES 2027 Cinematic Introduction"
      data-testid="cinematic-intro-overlay"
      className={`fixed inset-0 z-[var(--z-modal)] flex flex-col items-center justify-between overflow-hidden bg-[var(--night)] px-6 py-8 text-[var(--ivory)] transition-opacity duration-[600ms] ${
        exiting ? "pointer-events-none opacity-0" : "opacity-100"
      }`}
    >
      {/* Layer 1: Temple Stone Hall Backdrop (owner scene.webp when supplied, else architectural parallax silhouette) */}
      {mascotConfig.intro.sceneAvailable ? (
        <Image
          src={mascotConfig.intro.sceneSrc}
          alt=""
          fill
          priority
          sizes="100vw"
          className="pointer-events-none object-cover opacity-50"
        />
      ) : null}

      {/* Layer 2: Temple radial amber glow & shafts of warm light */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{ backgroundImage: "var(--gradient-temple)" }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 left-1/4 h-[130%] w-40 -rotate-12 bg-[var(--amber)]/[0.06] blur-xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 right-1/4 h-[130%] w-44 rotate-12 bg-[var(--gold)]/[0.05] blur-xl"
      />

      {/* Layer 3: Drifting smoke & carved temple-pillar silhouette */}
      <div
        aria-hidden="true"
        className="temple-pattern pointer-events-none absolute inset-0"
      />
      <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none absolute inset-0" />

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 flex h-[58vh] max-h-[460px] items-end justify-center"
      >
        {/* Ruined Temple Pillar & Throne Silhouette */}
        <svg viewBox="0 0 640 320" className="h-full w-auto max-w-full opacity-35">
          {/* Left & Right Carved Stone Temple Pillars */}
          <path
            d="M52,320 L52,55 L38,55 L38,32 L116,32 L116,55 L102,55 L102,320 Z"
            fill="var(--surface)"
            stroke="var(--border-strong)"
            strokeWidth="1.5"
          />
          <path
            d="M538,320 L538,55 L524,55 L524,32 L602,32 L602,55 L588,55 L588,320 Z"
            fill="var(--surface)"
            stroke="var(--border-strong)"
            strokeWidth="1.5"
          />
          {/* Stepped Temple Stone Throne */}
          <path
            d="M210,320 L225,180 L250,180 L250,96 L320,62 L390,96 L390,180 L415,180 L430,320 Z"
            fill="var(--surface)"
            stroke="var(--amber)"
            strokeOpacity="0.45"
            strokeWidth="2"
          />
          <rect x="242" y="255" width="156" height="65" fill="var(--raised)" />
          <rect x="268" y="215" width="104" height="40" fill="var(--raised)" />
        </svg>
        {mascotConfig.intro.lionThroneAvailable ? (
          <div className="pointer-events-none absolute bottom-0 left-1/2 h-[48vh] max-h-[400px] w-64 -translate-x-1/2 opacity-90">
            <Image
              src={mascotConfig.intro.lionThroneSrc}
              alt=""
              fill
              priority
              sizes="256px"
              className="object-contain object-bottom drop-shadow-[0_14px_32px_rgba(227,154,45,0.4)]"
            />
          </div>
        ) : (
          <div className="absolute bottom-24 opacity-45">
            <Mascot variant="full" size="hero" decorative />
          </div>
        )}
      </div>

      {/* Top Bar: Sound OFF default + Skip Intro */}
      <div className="relative z-10 flex w-full max-w-5xl items-center justify-between gap-4">
        <button
          type="button"
          onClick={toggleAudio}
          aria-pressed={audioOn}
          className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius-pill)] border border-[var(--border-strong)] bg-[var(--surface)]/90 px-4 py-2 text-xs font-bold text-[var(--ivory)] hover:border-[var(--gold)]"
        >
          {audioOn ? (
            <>
              <Volume2 className="h-4 w-4 text-[var(--gold)]" aria-hidden="true" />
              <span>Sound On</span>
            </>
          ) : (
            <>
              <VolumeX className="h-4 w-4 text-[var(--dim)]" aria-hidden="true" />
              <span>Sound Off</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={finish}
          className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius-pill)] border-[1.5px] border-[var(--ivory)]/75 bg-[var(--surface)] px-5 py-2 text-xs font-extrabold tracking-wider text-[var(--ivory)] uppercase hover:border-[var(--gold)] hover:text-[var(--gold)]"
        >
          <span>Skip Intro</span>
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {/* Center 05 -> 01 Countdown & Display Wordmark */}
      <div className="relative z-10 my-auto flex flex-col items-center text-center">
        <span className="inline-flex items-center gap-1.5 rounded-[var(--radius-pill)] border border-[var(--gold)]/50 bg-[var(--surface)] px-3.5 py-1 font-mono text-xs font-bold text-[var(--gold)] uppercase">
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Shristhi Cultural Association · TCE Madurai</span>
        </span>
        <p className="mt-5 font-[family-name:var(--font-display)] text-5xl font-black tracking-tight text-[var(--ivory)] sm:text-7xl">
          TRACES <span className="text-[var(--gold)]">&apos;27</span>
        </p>
        <p className="mt-2 font-[family-name:var(--font-script)] text-xl text-[var(--soft)] sm:text-2xl">
          {siteConfig.tagline}
        </p>
        <div
          aria-live="polite"
          className="mt-8 font-[family-name:var(--font-mono)] text-6xl font-extrabold tabular-nums text-[var(--gold)] sm:text-7xl"
        >
          {String(secondsLeft).padStart(2, "0")}
        </div>
      </div>

      <p className="relative z-10 font-mono text-[11px] text-[var(--dim)]">
        Press Esc or Enter to skip straight to TRACES &apos;27
      </p>
    </div>
  );
}
