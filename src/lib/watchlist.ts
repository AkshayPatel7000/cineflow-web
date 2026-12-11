import { contentKey, normalizeItem } from "./format";
import { clearStore, getAllRecords, getRecord, putRecord, removeRecord } from "./storage";
import type { MediaItem, MediaSource, MediaType, WatchlistRecord } from "./types";

const STORE = "watchlist" as const;

export async function getAllWatchlist(): Promise<WatchlistRecord[]> {
  const items = await getAllRecords<WatchlistRecord>(STORE);
  return items.sort((a, b) => (b.addedAt || 0) - (a.addedAt || 0));
}

export async function isSavedInWatchlist(
  source: MediaSource,
  mediaType: MediaType,
  contentId: number | string
): Promise<boolean> {
  const id = contentKey(source, mediaType, contentId);
  const found = await getRecord<WatchlistRecord>(STORE, id);
  return Boolean(found);
}

export async function addToWatchlist(item: MediaItem): Promise<WatchlistRecord> {
  const norm = normalizeItem(item);
  const id = contentKey(norm.source, norm.mediaType, norm.contentId);
  const record: WatchlistRecord = {
    id,
    source: norm.source,
    type: norm.mediaType,
    mediaType: norm.mediaType,
    media_type: norm.mediaType,
    contentId: norm.contentId,
    externalId: norm.externalId,
    idMal: norm.idMal || null,
    title: norm.title,
    posterPath: norm.posterPath,
    backdropPath: norm.backdropPath,
    posterUrl: norm.posterUrl,
    backdropUrl: norm.backdropUrl,
    year: norm.year,
    rating: norm.rating,
    addedAt: Date.now(),
  };
  return putRecord(STORE, record);
}

export async function removeFromWatchlist(
  source: MediaSource,
  mediaType: MediaType,
  contentId: number | string
): Promise<void> {
  const id = contentKey(source, mediaType, contentId);
  return removeRecord(STORE, id);
}

export async function toggleWatchlist(
  item: MediaItem
): Promise<{ saved: boolean; item: WatchlistRecord }> {
  const norm = normalizeItem(item);
  const id = contentKey(norm.source, norm.mediaType, norm.contentId);
  const existing = await getRecord<WatchlistRecord>(STORE, id);
  if (existing) {
    await removeRecord(STORE, id);
    return { saved: false, item: existing };
  }
  const savedItem = await addToWatchlist(item);
  return { saved: true, item: savedItem };
}

export async function clearWatchlist(): Promise<void> {
  return clearStore(STORE);
}
