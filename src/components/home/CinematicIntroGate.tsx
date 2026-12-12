"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import {
  INTRO_STORAGE_KEY,
  shouldSkipForEnvironment,
} from "./introUtils";

const LazyCinematicIntroOverlay = dynamic(
  () => import("./CinematicIntroOverlay").then((m) => m.CinematicIntroOverlay),
  { ssr: false }
);

export function CinematicIntroGate({ enabled = false }: { enabled?: boolean }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!enabled) return;

    const maybeOpen = (forceReplay = false) => {
      if (shouldSkipForEnvironment()) return;
      try {
        const seen = sessionStorage.getItem(INTRO_STORAGE_KEY) === "1";
        if (forceReplay || !seen) {
          setVisible(true);
        }
      } catch {
        setVisible(true);
      }
    };

    const params = new URLSearchParams(window.location.search);
    const replayParam = params.get("replay") === "1";
    queueMicrotask(() => maybeOpen(replayParam));

    const onReplay = () => maybeOpen(true);
    window.addEventListener("traces:replay-intro", onReplay);
    return () => window.removeEventListener("traces:replay-intro", onReplay);
  }, [enabled]);

  if (!enabled || !visible) return null;

  return <LazyCinematicIntroOverlay onComplete={() => setVisible(false)} />;
}
