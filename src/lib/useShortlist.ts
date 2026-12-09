"use client";

import { useCallback, useSyncExternalStore } from "react";
import { SHORTLIST_STORAGE_KEY } from "./shortlist";

const EMPTY_SLUGS: string[] = [];
const SHORTLIST_EVENT = "traces27:shortlist-change";

let cachedRaw: string | null = null;
let cachedParsed: string[] = EMPTY_SLUGS;

function readShortlistSnapshot(): string[] {
  if (typeof window === "undefined") return EMPTY_SLUGS;
  try {
    const raw = window.localStorage.getItem(SHORTLIST_STORAGE_KEY);
    if (raw === cachedRaw) return cachedParsed;
    cachedRaw = raw;
    if (!raw) {
      cachedParsed = EMPTY_SLUGS;
      return cachedParsed;
    }
    const parsed = JSON.parse(raw);
    cachedParsed = Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === "string")
      : EMPTY_SLUGS;
    return cachedParsed;
  } catch {
    return EMPTY_SLUGS;
  }
}

function getServerSnapshot(): string[] {
  return EMPTY_SLUGS;
}

function subscribeShortlist(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const onStorage = (e: StorageEvent) => {
    if (e.key === null || e.key === SHORTLIST_STORAGE_KEY) {
      callback();
    }
  };
  window.addEventListener("storage", onStorage);
  window.addEventListener(SHORTLIST_EVENT, callback);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(SHORTLIST_EVENT, callback);
  };
}

export function useShortlist() {
  const savedSlugs = useSyncExternalStore(
    subscribeShortlist,
    readShortlistSnapshot,
    getServerSnapshot
  );

  const toggleSlug = useCallback((slug: string): boolean => {
    const current = readShortlistSnapshot();
    const exists = current.includes(slug);
    const next = exists ? current.filter((s) => s !== slug) : [...current, slug];
    try {
      window.localStorage.setItem(SHORTLIST_STORAGE_KEY, JSON.stringify(next));
      window.dispatchEvent(new Event(SHORTLIST_EVENT));
    } catch {
      // Ignore storage write errors
    }
    return !exists;
  }, []);

  return { savedSlugs, toggleSlug };
}
