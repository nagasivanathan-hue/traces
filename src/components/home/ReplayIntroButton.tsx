"use client";

import { RotateCcw } from "lucide-react";
import { useRouter } from "next/navigation";
import { INTRO_STORAGE_KEY } from "./introUtils";

export function ReplayIntroButton({ introEnabled }: { introEnabled?: boolean }) {
  const router = useRouter();
  if (!introEnabled) return null;

  const replay = () => {
    try {
      sessionStorage.removeItem(INTRO_STORAGE_KEY);
    } catch {
      // ignore sessionStorage restrictions
    }
    if (window.location.pathname === "/") {
      window.dispatchEvent(new CustomEvent("traces:replay-intro"));
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else {
      router.push("/?replay=1");
    }
  };

  return (
    <button
      type="button"
      onClick={replay}
      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--aqua)] hover:text-[var(--gold)] hover:underline"
    >
      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
      <span>Replay intro</span>
    </button>
  );
}
