"use client";

import { useEffect, useRef, useState } from "react";
import { PawPrint } from "@/components/graphics";

interface PawMark {
  id: number;
  x: number;
  y: number;
  rotate: number;
  scale: number;
}

const MAX_TRAIL = 40;
const MAX_STAMPS = 12;

/**
 * Signature "Leave your trace" interaction: amber lion paw prints on fine pointers.
 * - Up to 40 lightweight cursor trail particles across the viewport.
 * - Up to 12 hero click-stamps when clicking non-interactive hero background surfaces.
 * - Automatically disabled on touch/coarse pointers and under prefers-reduced-motion.
 */
export function PawTraceField() {
  const [enabled, setEnabled] = useState(false);
  const [trail, setTrail] = useState<PawMark[]>([]);
  const [stamps, setStamps] = useState<PawMark[]>([]);
  const seqRef = useRef(0);
  const lastMoveRef = useRef(0);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const finePointer = window.matchMedia("(pointer: fine)");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    const update = () => {
      const next = finePointer.matches && !reducedMotion.matches;
      setEnabled(next);
      if (!next) {
        setTrail([]);
        setStamps([]);
      }
    };
    update();

    finePointer.addEventListener("change", update);
    reducedMotion.addEventListener("change", update);
    return () => {
      finePointer.removeEventListener("change", update);
      reducedMotion.removeEventListener("change", update);
    };
  }, []);

  useEffect(() => {
    if (!enabled) {
      return;
    }

    const handleMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" && e.pointerType !== "pen") return;
      const now = performance.now();
      if (now - lastMoveRef.current < 48) return;
      lastMoveRef.current = now;

      const id = ++seqRef.current;
      const angle = ((id % 2 === 0 ? -1 : 1) * (10 + (id % 14)));
      setTrail((prev) => [
        ...prev.slice(-(MAX_TRAIL - 1)),
        { id, x: e.clientX, y: e.clientY, rotate: angle, scale: 0.78 },
      ]);
    };

    const handleClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      if (target.closest("a, button, input, select, textarea, summary, [role='button']")) {
        return;
      }
      const heroSection = target.closest("[data-hero-trace-zone='true']");
      if (!heroSection) return;

      const id = ++seqRef.current;
      const rotate = ((id % 5) - 2) * 11;
      setStamps((prev) => [
        ...prev.slice(-(MAX_STAMPS - 1)),
        { id, x: e.clientX, y: e.clientY, rotate, scale: 1.15 },
      ]);
    };

    window.addEventListener("pointermove", handleMove, { passive: true });
    window.addEventListener("click", handleClick, { passive: true });

    const prune = window.setInterval(() => {
      setTrail((prev) => (prev.length > 0 ? prev.slice(1) : prev));
    }, 180);

    return () => {
      window.removeEventListener("pointermove", handleMove);
      window.removeEventListener("click", handleClick);
      window.clearInterval(prune);
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <div
      aria-hidden="true"
      data-testid="paw-trace-field"
      className="pointer-events-none fixed inset-0 z-[var(--z-base)] overflow-hidden"
    >
      {trail.map((p, idx) => {
        const ageRatio = (idx + 1) / Math.max(1, trail.length);
        return (
          <div
            key={`t-${p.id}`}
            style={{
              transform: `translate3d(${p.x - 10}px, ${p.y - 10}px, 0) rotate(${p.rotate}deg) scale(${p.scale})`,
              opacity: Math.max(0.08, ageRatio * 0.45),
            }}
            className="absolute top-0 left-0 will-change-transform transition-opacity duration-300"
          >
            <PawPrint className="h-5 w-5 text-[var(--amber)]" />
          </div>
        );
      })}
      {stamps.map((s) => (
        <div
          key={`s-${s.id}`}
          style={{
            transform: `translate3d(${s.x - 14}px, ${s.y - 14}px, 0) rotate(${s.rotate}deg) scale(${s.scale})`,
          }}
          className="absolute top-0 left-0 opacity-65 drop-shadow-[0_4px_12px_rgba(227,154,45,0.4)]"
        >
          <PawPrint className="h-7 w-7 text-[var(--gold)]" />
        </div>
      ))}
    </div>
  );
}
