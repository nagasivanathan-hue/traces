"use client";

import { useCallback, useEffect, useState } from "react";
import { MAX_EVENTS_PER_PARTICIPANT } from "@/config/pricing";
import type { ParticipationModeChoice } from "@/lib/deadlines";

export interface BucketEntry {
  slug: string;
  mode: ParticipationModeChoice;
}

export const REGISTRATION_BUCKET_KEY = "traces27_reg_bucket_v1";
const BUCKET_EVENT_NAME = "traces27:bucket-changed";

function readBucketFromStorage(): BucketEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(REGISTRATION_BUCKET_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const seen = new Set<string>();
    const clean: BucketEntry[] = [];
    for (const item of parsed) {
      if (item && typeof item.slug === "string" && item.slug.trim()) {
        const slug = item.slug.trim();
        if (seen.has(slug)) continue;
        seen.add(slug);
        clean.push({
          slug,
          mode: item.mode === "group" ? "group" : "individual",
        });
      }
      if (clean.length >= MAX_EVENTS_PER_PARTICIPANT) break;
    }
    return clean;
  } catch {
    return [];
  }
}

function writeBucketToStorage(entries: BucketEntry[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(REGISTRATION_BUCKET_KEY, JSON.stringify(entries));
    window.dispatchEvent(new CustomEvent(BUCKET_EVENT_NAME));
  } catch {
    // ignore private browsing / quota errors
  }
}

export function useRegistrationBucket() {
  const [entries, setEntries] = useState<BucketEntry[]>(() => readBucketFromStorage());

  useEffect(() => {
    const sync = () => setEntries(readBucketFromStorage());
    const onStorage = (e: StorageEvent) => {
      if (e.key === REGISTRATION_BUCKET_KEY) sync();
    };
    window.addEventListener("storage", onStorage);
    window.addEventListener(BUCKET_EVENT_NAME, sync);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener(BUCKET_EVENT_NAME, sync);
    };
  }, []);

  const addItem = useCallback(
    (slug: string, mode: ParticipationModeChoice = "individual"): { ok: boolean; reason?: string } => {
      const current = readBucketFromStorage();
      if (current.some((item) => item.slug === slug)) {
        return { ok: true };
      }
      if (current.length >= MAX_EVENTS_PER_PARTICIPANT) {
        return {
          ok: false,
          reason: `Maximum ${MAX_EVENTS_PER_PARTICIPANT} events can be added to your bucket.`,
        };
      }
      const next = [...current, { slug, mode }];
      setEntries(next);
      writeBucketToStorage(next);
      return { ok: true };
    },
    []
  );

  const removeItem = useCallback((slug: string) => {
    const next = readBucketFromStorage().filter((item) => item.slug !== slug);
    setEntries(next);
    writeBucketToStorage(next);
  }, []);

  const setItemMode = useCallback((slug: string, mode: ParticipationModeChoice) => {
    const next = readBucketFromStorage().map((item) =>
      item.slug === slug ? { ...item, mode } : item
    );
    setEntries(next);
    writeBucketToStorage(next);
  }, []);

  const clearBucket = useCallback(() => {
    setEntries([]);
    writeBucketToStorage([]);
  }, []);

  const replaceBucket = useCallback((nextEntries: BucketEntry[]) => {
    const seen = new Set<string>();
    const bounded: BucketEntry[] = [];
    for (const item of nextEntries) {
      if (!item.slug || seen.has(item.slug)) continue;
      seen.add(item.slug);
      bounded.push({ slug: item.slug, mode: item.mode === "group" ? "group" : "individual" });
      if (bounded.length >= MAX_EVENTS_PER_PARTICIPANT) break;
    }
    setEntries(bounded);
    writeBucketToStorage(bounded);
  }, []);

  return {
    entries,
    slugs: entries.map((e) => e.slug),
    addItem,
    removeItem,
    setItemMode,
    clearBucket,
    replaceBucket,
  };
}
