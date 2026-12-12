export const INTRO_STORAGE_KEY = "traces27_intro_seen_v1";

export function shouldSkipForEnvironment(): boolean {
  if (typeof window === "undefined") return true;
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
    return true;
  }
  const nav = navigator as Navigator & {
    connection?: { saveData?: boolean; effectiveType?: string };
  };
  if (nav.connection?.saveData) return true;
  if (
    nav.connection?.effectiveType &&
    ["slow-2g", "2g"].includes(nav.connection.effectiveType)
  ) {
    return true;
  }
  return false;
}
