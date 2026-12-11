"use client";

interface ViewSnapshot<T> {
  data: T;
  updatedAt: number;
}

const DEFAULT_VIEW_TTL_MS = 10 * 60 * 1000; // 10 minutes in-session snapshot
const viewCache = new Map<string, ViewSnapshot<unknown>>();

export function getViewCache<T>(
  key: string,
  maxAgeMs: number = DEFAULT_VIEW_TTL_MS
): T | null {
  if (typeof window === "undefined") return null;
  const entry = viewCache.get(key);
  if (!entry) return null;
  if (Date.now() - entry.updatedAt > maxAgeMs) {
    viewCache.delete(key);
    return null;
  }
  return entry.data as T;
}

export function setViewCache<T>(key: string, data: T): void {
  if (typeof window === "undefined") return;
  viewCache.set(key, {
    data,
    updatedAt: Date.now(),
  });
}

export function clearViewCache(prefix?: string): void {
  if (!prefix) {
    viewCache.clear();
    return;
  }
  for (const key of viewCache.keys()) {
    if (key.startsWith(prefix)) {
      viewCache.delete(key);
    }
  }
}
