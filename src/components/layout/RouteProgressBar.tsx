"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { HandprintLoader } from "@/components/ui/HandprintLoader";

/**
 * Coordinates non-blocking route transition feedback without ever hiding SSR content:
 * 1) Top --gradient-festival progress bar if navigation exceeds 150ms.
 * 2) Branded Handprint stamp loader if navigation exceeds 500ms.
 */
export function RouteProgressBar() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [showBar, setShowBar] = useState(false);
  const [showLoader, setShowLoader] = useState(false);
  const barTimerRef = useRef<number | null>(null);
  const loaderTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (barTimerRef.current !== null) {
      window.clearTimeout(barTimerRef.current);
      barTimerRef.current = null;
    }
    if (loaderTimerRef.current !== null) {
      window.clearTimeout(loaderTimerRef.current);
      loaderTimerRef.current = null;
    }
    const raf = window.requestAnimationFrame(() => {
      setShowBar(false);
      setShowLoader(false);
    });
    return () => window.cancelAnimationFrame(raf);
  }, [pathname, searchParams]);

  useEffect(() => {
    const onDocumentClick = (event: MouseEvent) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }
      const target = event.target as HTMLElement | null;
      const anchor = target?.closest("a");
      if (!anchor) return;
      const href = anchor.getAttribute("href");
      if (
        !href ||
        href.startsWith("#") ||
        href.startsWith("mailto:") ||
        href.startsWith("tel:") ||
        anchor.target === "_blank" ||
        anchor.hasAttribute("download")
      ) {
        return;
      }
      try {
        const dest = new URL(href, window.location.href);
        if (dest.origin !== window.location.origin) return;
        if (dest.pathname === window.location.pathname && dest.search === window.location.search) {
          return;
        }
      } catch {
        return;
      }

      if (barTimerRef.current !== null) window.clearTimeout(barTimerRef.current);
      if (loaderTimerRef.current !== null) window.clearTimeout(loaderTimerRef.current);
      barTimerRef.current = window.setTimeout(() => setShowBar(true), 150);
      loaderTimerRef.current = window.setTimeout(() => setShowLoader(true), 500);
    };

    document.addEventListener("click", onDocumentClick, true);
    return () => {
      document.removeEventListener("click", onDocumentClick, true);
      if (barTimerRef.current !== null) window.clearTimeout(barTimerRef.current);
      if (loaderTimerRef.current !== null) window.clearTimeout(loaderTimerRef.current);
    };
  }, []);

  if (!showBar && !showLoader) return null;

  return (
    <>
      {showBar ? (
        <div
          aria-hidden="true"
          style={{ backgroundImage: "var(--gradient-festival)" }}
          className="pointer-events-none fixed inset-x-0 top-0 z-[var(--z-toast)] h-1 motion-safe:animate-pulse"
        />
      ) : null}
      {showLoader ? (
        <div className="pointer-events-none fixed inset-x-0 top-24 z-[var(--z-sticky)] flex justify-center px-4">
          <HandprintLoader delayMs={0} />
        </div>
      ) : null}
    </>
  );
}
