"use client";

import { useEffect, useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";

/**
 * Uses document.fonts.ready only to time a subtle hero intro polish—never to gate
 * visibility or delay First Contentful Paint / LCP.
 */
export function HeroIntro({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  const [fontsReady, setFontsReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    if (typeof document !== "undefined" && document.fonts?.ready) {
      document.fonts.ready.then(() => {
        if (!cancelled) setFontsReady(true);
      });
    } else {
      const raf = window.requestAnimationFrame(() => setFontsReady(true));
      return () => window.cancelAnimationFrame(raf);
    }
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div
      data-fonts-ready={fontsReady ? "true" : "false"}
      className={cn(
        "transition-transform duration-300 ease-out motion-reduce:transition-none",
        fontsReady ? "translate-y-0" : "translate-y-0",
        className
      )}
    >
      {children}
    </div>
  );
}
