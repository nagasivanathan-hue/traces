"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Sparkles, Volume2, VolumeX, X } from "lucide-react";
import { siteConfig } from "@/config/site";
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

  // 5 -> 4 -> 3 -> 2 -> 1 exact countdown timer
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

  // Capped ember canvas paused when tab is hidden
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const palette = ["#FFC62E", "#FF8A1F", "#FF2D9B", "#4D63FF"];
    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener("resize", resize);

    const embers: Ember[] = Array.from({ length: 28 }, (_, i) => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      vx: (Math.random() - 0.5) * 0.45,
      vy: -(0.4 + Math.random() * 0.9),
      radius: 1.5 + Math.random() * 2.5,
      alpha: 0.35 + Math.random() * 0.55,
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

  // Opt-in ambient synthesizer strictly after explicit user click
  const toggleAudio = () => {
    if (!audioOn) {
      try {
        const AudioCtor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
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
      className={`fixed inset-0 z-[var(--z-modal)] flex flex-col items-center justify-between overflow-hidden bg-[var(--night-deep)] px-6 py-8 text-[var(--ivory)] transition-opacity duration-[600ms] ${
        exiting ? "pointer-events-none opacity-0" : "opacity-100"
      }`}
    >
      {/* Post-apocalyptic aurora smoke wash + throne parallax silhouette */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            "radial-gradient(circle at 50% 28%, rgba(255,45,155,0.22), transparent 52%), radial-gradient(circle at 22% 72%, rgba(77,99,255,0.25), transparent 56%), radial-gradient(circle at 78% 70%, rgba(255,138,31,0.18), transparent 55%)",
        }}
      />
      <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none absolute inset-0" />

      {/* TODO(owner): replace silhouette with owner-supplied layered AVIF/WebP throne artwork <= 250KB in /public/intro/ after rights & consent */}
      <svg
        aria-hidden="true"
        viewBox="0 0 400 280"
        className="pointer-events-none absolute bottom-0 left-1/2 h-[54vh] max-h-[420px] w-auto -translate-x-1/2 opacity-30"
      >
        <path
          d="M140,280 L145,140 L125,135 L132,70 L165,42 L200,24 L235,42 L268,70 L275,135 L255,140 L260,280 Z"
          fill="var(--surface)"
          stroke="var(--border-strong)"
          strokeWidth="2"
        />
        <circle cx="200" cy="78" r="22" fill="var(--raised)" />
        <path d="M168,170 C172,118 228,118 232,170 L240,260 L160,260 Z" fill="var(--raised)" />
      </svg>

      {/* Top Bar: Audio OFF default toggle + Skip Intro */}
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

      {/* Center 05 -> 01 Countdown & Glowing Display Wordmark */}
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
          className="mt-8 font-[family-name:var(--font-mono)] text-6xl font-extrabold tabular-nums text-[var(--gold)] drop-shadow-[0_0_24px_rgba(255,198,46,0.55)] sm:text-7xl"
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
