export interface ScannerRosterEntry {
  participantId: number;
  participantCode: string;
  publicId: string | null;
  fullName: string;
  collegeName: string;
  selectedEventSlugs: string[];
  checkedInKeys: string[]; // format: `${checkType}:${eventSlug ?? "gate"}`
}

export interface OfflineCheckInQueueItem {
  id: string;
  participantCode: string;
  checkType: "campus_gate" | "event_reporting" | "proshow_gate";
  eventSlug?: string;
  checkInMethod: "qr" | "manual";
  queuedAtIso: string;
}

export interface OfflineEvaluationOutcome {
  valid: boolean;
  duplicate: boolean;
  status: "success" | "warning" | "error";
  message: string;
  participant?: {
    participantCode: string;
    fullName: string;
    collegeName: string;
  };
}

export interface ScannerSnapshotState {
  syncedAtIso: string | null;
  entries: ScannerRosterEntry[];
  queue: OfflineCheckInQueueItem[];
}

const DB_NAME = "traces_scanner_offline";
const DB_VERSION = 1;
const STORE_META = "meta";
const STORE_QUEUE = "checkin_queue";

function hasIdb(): boolean {
  return typeof indexedDB !== "undefined";
}

function openScannerDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_META)) {
        db.createObjectStore(STORE_META);
      }
      if (!db.objectStoreNames.contains(STORE_QUEUE)) {
        db.createObjectStore(STORE_QUEUE, { keyPath: "id" });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error("IndexedDB open failed."));
  });
}

export async function saveRosterSnapshotToIdb(
  entries: ScannerRosterEntry[],
  syncedAtIso: string = new Date().toISOString()
): Promise<void> {
  if (!hasIdb()) return;
  const db = await openScannerDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_META, "readwrite");
    const store = tx.objectStore(STORE_META);
    store.put({ entries, syncedAtIso }, "snapshot");
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error("Failed writing snapshot."));
  });
  db.close();
}

export async function loadScannerOfflineStateFromIdb(): Promise<ScannerSnapshotState> {
  if (!hasIdb()) {
    return { syncedAtIso: null, entries: [], queue: [] };
  }
  const db = await openScannerDb();
  try {
    const [snapshot, queue] = await Promise.all([
      new Promise<{ entries?: ScannerRosterEntry[]; syncedAtIso?: string } | null>(
        (resolve, reject) => {
          const tx = db.transaction(STORE_META, "readonly");
          const req = tx.objectStore(STORE_META).get("snapshot");
          req.onsuccess = () =>
            resolve((req.result as { entries?: ScannerRosterEntry[]; syncedAtIso?: string }) ?? null);
          req.onerror = () => reject(req.error);
        }
      ),
      new Promise<OfflineCheckInQueueItem[]>((resolve, reject) => {
        const tx = db.transaction(STORE_QUEUE, "readonly");
        const req = tx.objectStore(STORE_QUEUE).getAll();
        req.onsuccess = () => resolve((req.result as OfflineCheckInQueueItem[]) ?? []);
        req.onerror = () => reject(req.error);
      }),
    ]);

    return {
      syncedAtIso: snapshot?.syncedAtIso ?? null,
      entries: snapshot?.entries ?? [],
      queue,
    };
  } finally {
    db.close();
  }
}

export async function enqueueOfflineCheckIn(item: OfflineCheckInQueueItem): Promise<void> {
  if (!hasIdb()) return;
  const db = await openScannerDb();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction([STORE_QUEUE, STORE_META], "readwrite");
      tx.objectStore(STORE_QUEUE).put(item);
      const snapReq = tx.objectStore(STORE_META).get("snapshot");
      snapReq.onsuccess = () => {
        const snap = snapReq.result as
          | { entries: ScannerRosterEntry[]; syncedAtIso: string }
          | undefined;
        if (snap?.entries) {
          const key = `${item.checkType}:${item.eventSlug ?? "gate"}`;
          const updatedEntries = snap.entries.map((e) => {
            if (e.participantCode !== item.participantCode) return e;
            if (e.checkedInKeys.includes(key)) return e;
            return { ...e, checkedInKeys: [...e.checkedInKeys, key] };
          });
          tx.objectStore(STORE_META).put(
            { entries: updatedEntries, syncedAtIso: snap.syncedAtIso },
            "snapshot"
          );
        }
      };
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error("Queue write failed."));
    });
  } finally {
    db.close();
  }
}

export async function removeOfflineQueueItem(id: string): Promise<void> {
  if (!hasIdb()) return;
  const db = await openScannerDb();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_QUEUE, "readwrite");
      tx.objectStore(STORE_QUEUE).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}

/**
 * Evaluates a scanned/typed participant ID cleanly against the cached offline roster snapshot.
 * Detects VALID, ALREADY CHECKED-IN, and INVALID (missing / wrong event).
 */
export function evaluateOfflineCheckIn(params: {
  entries: ScannerRosterEntry[];
  codeOrId: string;
  checkType: "campus_gate" | "event_reporting" | "proshow_gate";
  eventSlug?: string;
}): OfflineEvaluationOutcome {
  const norm = params.codeOrId.trim().toUpperCase();
  if (!norm) {
    return { valid: false, duplicate: false, status: "error", message: "INVALID — Enter an ID or QR." };
  }

  const entry = params.entries.find(
    (e) =>
      e.participantCode.toUpperCase() === norm ||
      (e.publicId != null && e.publicId.toUpperCase() === norm)
  );

  if (!entry) {
    return {
      valid: false,
      duplicate: false,
      status: "error",
      message: `INVALID — Participant ${norm} not found in cached roster.`,
    };
  }

  const participant = {
    participantCode: entry.participantCode,
    fullName: entry.fullName,
    collegeName: entry.collegeName,
  };

  if (
    params.checkType === "event_reporting" &&
    params.eventSlug &&
    !entry.selectedEventSlugs.includes(params.eventSlug)
  ) {
    return {
      valid: false,
      duplicate: false,
      status: "error",
      message: "INVALID — Participant not registered for this event.",
      participant,
    };
  }

  const key = `${params.checkType}:${params.eventSlug ?? "gate"}`;
  if (entry.checkedInKeys.includes(key)) {
    return {
      valid: true,
      duplicate: true,
      status: "warning",
      message: "ALREADY CHECKED-IN — Attendance previously recorded.",
      participant,
    };
  }

  return {
    valid: true,
    duplicate: false,
    status: "success",
    message: "VALID — Queued offline for sync.",
    participant,
  };
}
