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

export async function getCached<T>(key: string): Promise<T | null> {
  const entry = await getRecord<CacheEntry<T>>(STORE, key);
  if (!entry) return null;
  if (entry.expiresAt && entry.expiresAt <= Date.now()) {
    removeRecord(STORE, key).catch(() => {});
    return null;
  }
  return entry.data;
}

export async function getStaleCached<T>(key: string): Promise<T | null> {
  const entry = await getRecord<CacheEntry<T>>(STORE, key);
  return entry ? entry.data : null;
}

export async function setCached<T>(
  key: string,
  data: T,
  ttlMs: number = TTL_DETAILS
): Promise<T> {
  const now = Date.now();
  await putRecord<CacheEntry<T>>(STORE, {
    id: key,
    data,
    cachedAt: now,
    expiresAt: now + ttlMs,
  });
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

  try {
    const fresh = await fetcherFn();
    return await setCached(key, fresh, ttlMs);
  } catch (err) {
    if (!allowStaleOnError) throw err;
    const stale = await getStaleCached<T>(key);
    if (stale !== null) return stale;
    throw err;
  }
}

export async function pruneExpiredCache(): Promise<number> {
  const now = Date.now();
  const entries = await getAllRecords<CacheEntry<unknown>>(STORE);
  const expired = entries.filter((entry) => entry && entry.expiresAt && entry.expiresAt <= now);
  await Promise.all(expired.map((entry) => removeRecord(STORE, entry.id)));
  return expired.length;
}

export async function clearAllCache(): Promise<void> {
  return clearStore(STORE);
}
