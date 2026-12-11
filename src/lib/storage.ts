import { CINEFLOW_CONFIG } from "./config";
import type { UserSettings } from "./types";

export const STORES = [
  "watchlist",
  "watch_history",
  "episode_progress",
  "settings",
  "metadata_cache",
] as const;

export type StoreName = (typeof STORES)[number];

export const DEFAULT_SETTINGS: UserSettings = {
  id: "user_settings",
  theme: "cinematic",
  autoplay: false,
  showAdultContent: false,
  defaultAudio: "original",
  subtitleSize: "medium",
  animationEnabled: true,
};

let dbPromise: Promise<IDBDatabase | null> | null = null;
const memoryFallback: Record<string, Record<string, unknown>> = {};
let usingFallback = false;

STORES.forEach((name) => {
  memoryFallback[name] = {};
});

function readFallbackStore<T>(storeName: StoreName): Record<string, T> {
  if (typeof window !== "undefined") {
    try {
      const raw = window.localStorage.getItem(`cineflow_idb_${storeName}`);
      if (raw) return JSON.parse(raw) as Record<string, T>;
    } catch {
      // ignore storage errors
    }
  }
  return (memoryFallback[storeName] || {}) as Record<string, T>;
}

function writeFallbackStore<T>(storeName: StoreName, map: Record<string, T>): void {
  memoryFallback[storeName] = map as Record<string, unknown>;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(`cineflow_idb_${storeName}`, JSON.stringify(map));
    } catch {
      // ignore storage errors
    }
  }
}

function openDatabase(): Promise<IDBDatabase | null> {
  if (typeof window === "undefined") {
    usingFallback = true;
    return Promise.resolve(null);
  }
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve) => {
    const idb = window.indexedDB;
    if (!idb) {
      usingFallback = true;
      resolve(null);
      return;
    }

    let settled = false;
    const finish = (db: IDBDatabase | null, fallback = false) => {
      if (settled) return;
      settled = true;
      clearTimeout(guardTimer);
      if (fallback) usingFallback = true;
      resolve(db);
    };

    // Never allow a blocked/stalled IndexedDB open to hang the app indefinitely
    const guardTimer = setTimeout(() => {
      finish(null, true);
    }, 1500);

    try {
      const req = idb.open(
        CINEFLOW_CONFIG.db.name || "CineFlowDB",
        CINEFLOW_CONFIG.db.version || 1
      );

      req.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;
        if (!db.objectStoreNames.contains("watchlist")) {
          db.createObjectStore("watchlist", { keyPath: "id" });
        }
        if (!db.objectStoreNames.contains("watch_history")) {
          const historyStore = db.createObjectStore("watch_history", { keyPath: "id" });
          historyStore.createIndex("updatedAt", "updatedAt", { unique: false });
        }
        if (!db.objectStoreNames.contains("episode_progress")) {
          const epStore = db.createObjectStore("episode_progress", { keyPath: "id" });
          epStore.createIndex("showId", "showId", { unique: false });
        }
        if (!db.objectStoreNames.contains("settings")) {
          db.createObjectStore("settings", { keyPath: "id" });
        }
        if (!db.objectStoreNames.contains("metadata_cache")) {
          const cacheStore = db.createObjectStore("metadata_cache", { keyPath: "id" });
          cacheStore.createIndex("expiresAt", "expiresAt", { unique: false });
        }
      };

      req.onsuccess = (event) => {
        finish((event.target as IDBOpenDBRequest).result, false);
      };

      req.onerror = () => {
        finish(null, true);
      };

      req.onblocked = () => {
        finish(null, true);
      };
    } catch {
      finish(null, true);
    }
  });

  return dbPromise;
}

function runTx<T>(
  storeName: StoreName,
  mode: IDBTransactionMode,
  operation: (store: IDBObjectStore | null) => IDBRequest | T | Promise<T>
): Promise<T> {
  return openDatabase().then((db) => {
    if (!db || usingFallback) {
      return Promise.resolve(operation(null) as T);
    }
    return new Promise<T>((resolve, reject) => {
      try {
        const tx = db.transaction(storeName, mode);
        const store = tx.objectStore(storeName);
        const req = operation(store);
        if (req && typeof (req as IDBRequest).onsuccess !== "undefined") {
          const idbReq = req as IDBRequest;
          idbReq.onsuccess = () => resolve(idbReq.result as T);
          idbReq.onerror = () =>
            reject(idbReq.error || new Error("IndexedDB request failed"));
        } else {
          tx.oncomplete = () => resolve(undefined as T);
          tx.onerror = () =>
            reject(tx.error || new Error("IndexedDB transaction failed"));
        }
      } catch (err) {
        reject(err);
      }
    });
  });
}

export async function getRecord<T>(storeName: StoreName, id: string): Promise<T | null> {
  const result = await runTx<T | undefined | null>(storeName, "readonly", (store) => {
    if (!store) {
      const map = readFallbackStore<T>(storeName);
      return map[id] || null;
    }
    return store.get(id);
  });
  return result === undefined ? null : result;
}

export async function getAllRecords<T>(storeName: StoreName): Promise<T[]> {
  const items = await runTx<T[]>(storeName, "readonly", (store) => {
    if (!store) {
      const map = readFallbackStore<T>(storeName);
      return Object.keys(map).map((k) => map[k]);
    }
    if (typeof store.getAll === "function") {
      return store.getAll();
    }
    return new Promise<T[]>((resolve, reject) => {
      const list: T[] = [];
      const cursorReq = store.openCursor();
      cursorReq.onsuccess = (e) => {
        const cursor = (e.target as IDBRequest<IDBCursorWithValue | null>).result;
        if (cursor) {
          list.push(cursor.value as T);
          cursor.continue();
        } else {
          resolve(list);
        }
      };
      cursorReq.onerror = () => reject(cursorReq.error);
    });
  });
  return Array.isArray(items) ? items : [];
}

export async function putRecord<T extends { id: string }>(
  storeName: StoreName,
  record: T
): Promise<T> {
  await runTx(storeName, "readwrite", (store) => {
    if (!store) {
      const map = readFallbackStore<T>(storeName);
      map[record.id] = record;
      writeFallbackStore(storeName, map);
      return record;
    }
    return store.put(record);
  });
  return record;
}

export async function removeRecord(storeName: StoreName, id: string): Promise<void> {
  await runTx(storeName, "readwrite", (store) => {
    if (!store) {
      const map = readFallbackStore<unknown>(storeName);
      delete map[id];
      writeFallbackStore(storeName, map);
      return true;
    }
    return store.delete(id);
  });
}

export async function clearStore(storeName: StoreName): Promise<void> {
  await runTx(storeName, "readwrite", (store) => {
    if (!store) {
      writeFallbackStore(storeName, {});
      return true;
    }
    return store.clear();
  });
}

export async function getSettings(): Promise<UserSettings> {
  const saved = await getRecord<Partial<UserSettings>>("settings", "user_settings");
  return { ...DEFAULT_SETTINGS, ...(saved || {}), id: "user_settings" };
}

export async function saveSettings(
  partial: Partial<UserSettings>
): Promise<UserSettings> {
  const current = await getSettings();
  const next: UserSettings = { ...current, ...partial, id: "user_settings" };
  return putRecord("settings", next);
}

export async function estimateStorageUsage(): Promise<{
  supported: boolean;
  usage: number;
  quota: number;
}> {
  if (
    typeof navigator !== "undefined" &&
    navigator.storage &&
    typeof navigator.storage.estimate === "function"
  ) {
    try {
      const est = await navigator.storage.estimate();
      return {
        supported: true,
        usage: est.usage || 0,
        quota: est.quota || 0,
      };
    } catch {
      return { supported: false, usage: 0, quota: 0 };
    }
  }
  return { supported: false, usage: 0, quota: 0 };
}
