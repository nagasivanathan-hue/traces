"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";

const LazyPawTraceField = dynamic(
  () => import("./PawTraceField").then((m) => m.PawTraceField),
  { ssr: false }
);

export function PawTraceGate() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const idle = (window as unknown as {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    });
    if (idle.requestIdleCallback) {
      const id = idle.requestIdleCallback(() => setReady(true), { timeout: 1200 });
      return () => idle.cancelIdleCallback?.(id);
    }
    const timer = window.setTimeout(() => setReady(true), 300);
    return () => window.clearTimeout(timer);
  }, []);

  if (!ready) return null;
  return <LazyPawTraceField />;
}
