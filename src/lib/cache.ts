import { CINEFLOW_CONFIG } from "./config";
import { clearStore, getAllRecords, getRecord, putRecord, removeRecord } from "./storage";

const STORE = "metadata_cache" as const;

export const TTL_TRENDING = CINEFLOW_CONFIG.cache.trendingTtlMs;
export const TTL_DETAILS = CINEFLOW_CONFIG.cache.detailsTtlMs;

interface CacheEntry<T> {
  id: string;
  data: T;
  cachedAt: number;
  expiresAt: number;
}

// Fast synchronous in-memory cache + in-flight request deduplication
const memoryCache = new Map<string, CacheEntry<unknown>>();
const inflightRequests = new Map<string, Promise<unknown>>();

export function peekCachedSync<T>(key: string): T | null {
  const entry = memoryCache.get(key);
  if (!entry) return null;
  if (entry.expiresAt && entry.expiresAt <= Date.now()) {
    memoryCache.delete(key);
    return null;
  }
  return entry.data as T;
}

export async function getCached<T>(key: string): Promise<T | null> {
  const mem = peekCachedSync<T>(key);
  if (mem !== null) return mem;

  try {
    const entry = await getRecord<CacheEntry<T>>(STORE, key);
    if (!entry) return null;
    if (entry.expiresAt && entry.expiresAt <= Date.now()) {
      removeRecord(STORE, key).catch(() => {});
      return null;
    }
    memoryCache.set(key, entry);
    return entry.data;
  } catch {
    return null;
  }
}

export async function getStaleCached<T>(key: string): Promise<T | null> {
  const mem = memoryCache.get(key);
  if (mem) return mem.data as T;
  try {
    const entry = await getRecord<CacheEntry<T>>(STORE, key);
    return entry ? entry.data : null;
  } catch {
    return null;
  }
}

export async function setCached<T>(
  key: string,
  data: T,
  ttlMs: number = TTL_DETAILS
): Promise<T> {
  const now = Date.now();
  const record: CacheEntry<T> = {
    id: key,
    data,
    cachedAt: now,
    expiresAt: now + ttlMs,
  };
  memoryCache.set(key, record);
  putRecord<CacheEntry<T>>(STORE, record).catch(() => {});
  return data;
}

export async function getOrFetch<T>(
  key: string,
  fetcherFn: () => Promise<T>,
  ttlMs: number = TTL_DETAILS,
  allowStaleOnError = true
): Promise<T> {
  const cached = await getCached<T>(key);
  if (cached !== null) return cached;

  const existingInflight = inflightRequests.get(key) as Promise<T> | undefined;
  if (existingInflight) return existingInflight;

  const promise = (async () => {
    try {
      const fresh = await fetcherFn();
      return await setCached(key, fresh, ttlMs);
    } catch (err) {
      if (!allowStaleOnError) throw err;
      const stale = await getStaleCached<T>(key);
      if (stale !== null) return stale;
      throw err;
    } finally {
      inflightRequests.delete(key);
    }
  })();

  inflightRequests.set(key, promise);
  return promise;
}

export async function pruneExpiredCache(): Promise<number> {
  const now = Date.now();
  for (const [k, entry] of memoryCache.entries()) {
    if (entry.expiresAt && entry.expiresAt <= now) {
      memoryCache.delete(k);
    }
  }
  const entries = await getAllRecords<CacheEntry<unknown>>(STORE);
  const expired = entries.filter((entry) => entry && entry.expiresAt && entry.expiresAt <= now);
  await Promise.all(expired.map((entry) => removeRecord(STORE, entry.id)));
  return expired.length;
}

export async function clearAllCache(): Promise<void> {
  memoryCache.clear();
  inflightRequests.clear();
  return clearStore(STORE);
}

const VERSION_STORAGE_KEY = "cineflow_app_version";

export async function syncVersionedCache(appVersion: string): Promise<void> {
  if (typeof window === "undefined") return;
  try {
    const prev = window.localStorage.getItem(VERSION_STORAGE_KEY);
    if (prev && prev !== appVersion) {
      await clearAllCache();
    }
    if (prev !== appVersion) {
      window.localStorage.setItem(VERSION_STORAGE_KEY, appVersion);
    }
  } catch {
    // ignore storage errors
  }
}
