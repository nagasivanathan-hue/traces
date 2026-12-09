import { afterEach, describe, expect, it, vi } from "vitest";
import {
  INTRO_STORAGE_KEY,
  shouldSkipForEnvironment,
} from "@/components/home/introUtils";

describe("P6 Cinematic Intro environment & storage guards", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("defines a stable sessionStorage key", () => {
    expect(INTRO_STORAGE_KEY).toBe("traces27_intro_seen_v1");
  });

  it("skips during SSR when window is undefined", () => {
    vi.stubGlobal("window", undefined);
    expect(shouldSkipForEnvironment()).toBe(true);
  });

  it("skips when prefers-reduced-motion: reduce matches", () => {
    vi.stubGlobal("window", {
      matchMedia: (query: string) => ({
        matches: query === "(prefers-reduced-motion: reduce)",
      }),
    });
    vi.stubGlobal("navigator", {});
    expect(shouldSkipForEnvironment()).toBe(true);
  });

  it("skips when Save-Data is enabled", () => {
    vi.stubGlobal("window", {
      matchMedia: () => ({ matches: false }),
    });
    vi.stubGlobal("navigator", {
      connection: { saveData: true, effectiveType: "4g" },
    });
    expect(shouldSkipForEnvironment()).toBe(true);
  });

  it("skips on 2g / slow-2g connections", () => {
    vi.stubGlobal("window", {
      matchMedia: () => ({ matches: false }),
    });
    vi.stubGlobal("navigator", {
      connection: { saveData: false, effectiveType: "2g" },
    });
    expect(shouldSkipForEnvironment()).toBe(true);

    vi.stubGlobal("navigator", {
      connection: { saveData: false, effectiveType: "slow-2g" },
    });
    expect(shouldSkipForEnvironment()).toBe(true);
  });

  it("allows playback on capable motion & 4g environments", () => {
    vi.stubGlobal("window", {
      matchMedia: () => ({ matches: false }),
    });
    vi.stubGlobal("navigator", {
      connection: { saveData: false, effectiveType: "4g" },
    });
    expect(shouldSkipForEnvironment()).toBe(false);
  });
});
