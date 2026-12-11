import { contentKey, episodeKey } from "./format";
import { clearStore, getAllRecords, getRecord, putRecord, removeRecord } from "./storage";
import type { EpisodeProgressRecord, HistoryRecord, MediaSource, MediaType } from "./types";

const HISTORY_STORE = "watch_history" as const;
const EPISODE_STORE = "episode_progress" as const;

export interface SaveProgressPayload {
  source?: MediaSource;
  contentId: number | string;
  externalId?: number | string;
  mediaType?: MediaType;
  title?: string;
  posterPath?: string;
  backdropPath?: string;
  season?: number | null;
  episode?: number | null;
  currentTime?: number;
  duration?: number;
  completed?: boolean;
}

export async function saveProgress(
  payload: SaveProgressPayload
): Promise<HistoryRecord | null> {
  if (!payload || payload.contentId == null) return null;

  const source: MediaSource = payload.source || "tmdb";
  const mediaType: MediaType = payload.mediaType || "movie";
  const contentId = payload.contentId;
  const externalId = payload.externalId != null ? payload.externalId : contentId;
  const incomingTime = Math.max(0, Number(payload.currentTime) || 0);
  const incomingDuration = Math.max(0, Number(payload.duration) || 0);
  const now = Date.now();
  const id = contentKey(source, mediaType, contentId);

  const existing = await getRecord<HistoryRecord>(HISTORY_STORE, id);
  const preserveExisting =
    incomingDuration === 0 &&
    incomingTime <= 1 &&
    Boolean(existing && (existing.currentTime > 1 || existing.duration > 0));

  const currentTime = preserveExisting
    ? Number(existing?.currentTime || 0)
    : incomingTime > 0
    ? incomingTime
    : 1;
  const duration = preserveExisting
    ? Number(existing?.duration || 0)
    : incomingDuration;
  const progress =
    duration > 0
      ? Math.min(100, Math.round((currentTime / duration) * 100))
      : preserveExisting && existing?.progress
      ? existing.progress
      : 0;
  const completed =
    incomingDuration === 0
      ? Boolean(payload.completed)
      : Boolean(payload.completed) || progress >= 90;

  const record: HistoryRecord = {
    ...(existing || {}),
    id,
    source,
    contentId,
    externalId,
    mediaType,
    media_type: mediaType,
    title: payload.title || existing?.title || "Untitled",
    posterPath: payload.posterPath || existing?.posterPath || "",
    backdropPath: payload.backdropPath || existing?.backdropPath || "",
    season: payload.season != null ? Number(payload.season) : existing?.season ?? null,
    episode: payload.episode != null ? Number(payload.episode) : existing?.episode ?? null,
    currentTime,
    duration,
    progress,
    completed,
    updatedAt: now,
  };

  const tasks: Promise<unknown>[] = [putRecord(HISTORY_STORE, record)];

  if (payload.season != null && payload.episode != null) {
    const epId = episodeKey(source, contentId, payload.season, payload.episode);
    tasks.push(
      getRecord<EpisodeProgressRecord>(EPISODE_STORE, epId).then((epExisting) => {
        const preserveEp =
          incomingDuration === 0 &&
          incomingTime <= 1 &&
          Boolean(epExisting && (epExisting.currentTime > 1 || epExisting.duration > 0));
        const epTime = preserveEp
          ? Number(epExisting?.currentTime || 0)
          : incomingTime > 0
          ? incomingTime
          : 1;
        const epDur = preserveEp
          ? Number(epExisting?.duration || 0)
          : incomingDuration;
        const epProg =
          epDur > 0
            ? Math.min(100, Math.round((epTime / epDur) * 100))
            : preserveEp && epExisting?.progress
            ? epExisting.progress
            : 0;
        const epCompleted =
          incomingDuration === 0
            ? Boolean(payload.completed)
            : Boolean(payload.completed) || epProg >= 90;

        return putRecord<EpisodeProgressRecord>(EPISODE_STORE, {
          id: epId,
          source,
          showId: contentId,
          mediaType,
          season: Number(payload.season),
          episode: Number(payload.episode),
          currentTime: epTime,
          duration: epDur,
          progress: epProg,
          completed: epCompleted,
          updatedAt: now,
        });
      })
    );
  }

  await Promise.all(tasks);
  return record;
}

export async function markWatched(
  source: MediaSource,
  contentId: number | string,
  mediaType: MediaType,
  season?: number | null,
  episode?: number | null
): Promise<HistoryRecord> {
  const src: MediaSource = source || "tmdb";
  const type: MediaType = mediaType || "movie";
  const id = contentKey(src, type, contentId);
  const now = Date.now();

  const existing = await getRecord<HistoryRecord>(HISTORY_STORE, id);
  const record: HistoryRecord = {
    ...(existing || {}),
    id,
    source: src,
    contentId,
    externalId: existing?.externalId ?? contentId,
    mediaType: type,
    media_type: type,
    title: existing?.title || "Untitled",
    posterPath: existing?.posterPath || "",
    backdropPath: existing?.backdropPath || "",
    season: existing?.season ?? (season ?? null),
    episode: existing?.episode ?? (episode ?? null),
    currentTime: existing?.currentTime || 0,
    duration: existing?.duration || 0,
    progress: 100,
    completed: true,
    updatedAt: now,
  };

  const tasks: Promise<unknown>[] = [putRecord(HISTORY_STORE, record)];

  if (season != null && episode != null) {
    const epId = episodeKey(src, contentId, season, episode);
    tasks.push(
      getRecord<EpisodeProgressRecord>(EPISODE_STORE, epId).then((epExisting) =>
        putRecord<EpisodeProgressRecord>(EPISODE_STORE, {
          ...(epExisting || {}),
          id: epId,
          source: src,
          showId: contentId,
          mediaType: type,
          season: Number(season),
          episode: Number(episode),
          currentTime: epExisting?.currentTime || 0,
          duration: epExisting?.duration || 0,
          progress: 100,
          completed: true,
          updatedAt: now,
        })
      )
    );
  }

  await Promise.all(tasks);
  return record;
}

export async function getProgress(
  source: MediaSource,
  contentId: number | string,
  mediaType: MediaType
): Promise<HistoryRecord | null> {
  return getRecord<HistoryRecord>(HISTORY_STORE, contentKey(source, mediaType, contentId));
}

export async function getShowEpisodesProgress(
  source: MediaSource,
  showId: number | string
): Promise<Record<string, EpisodeProgressRecord>> {
  const src = source || "tmdb";
  const items = await getAllRecords<EpisodeProgressRecord>(EPISODE_STORE);
  const result: Record<string, EpisodeProgressRecord> = {};
  for (const item of items) {
    if (String(item.showId) === String(showId) && (item.source || "tmdb") === src) {
      result[`s${item.season}:e${item.episode}`] = item;
    }
  }
  return result;
}

function normalizeHistoryRecord(item: HistoryRecord): HistoryRecord {
  return {
    id: item.id,
    source: item.source || "tmdb",
    contentId: item.contentId,
    externalId: item.externalId != null ? item.externalId : item.contentId,
    mediaType: item.mediaType || item.media_type || "movie",
    media_type: item.mediaType || item.media_type || "movie",
    title: item.title || "Untitled",
    posterPath: item.posterPath || "",
    backdropPath: item.backdropPath || "",
    season: item.season != null ? item.season : null,
    episode: item.episode != null ? item.episode : null,
    progress: Number(item.progress) || 0,
    currentTime: Number(item.currentTime) || 0,
    duration: Number(item.duration) || 0,
    completed: Boolean(item.completed),
    updatedAt: Number(item.updatedAt) || 0,
  };
}

export async function getContinueWatching(limit = 20): Promise<HistoryRecord[]> {
  const items = await getAllRecords<HistoryRecord>(HISTORY_STORE);
  return items
    .filter((item) => item && !item.completed && (item.currentTime > 0 || item.updatedAt > 0))
    .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0))
    .slice(0, limit)
    .map(normalizeHistoryRecord);
}

export async function getHistory(limit = 50): Promise<HistoryRecord[]> {
  const items = await getAllRecords<HistoryRecord>(HISTORY_STORE);
  return items
    .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0))
    .slice(0, limit)
    .map(normalizeHistoryRecord);
}

export async function removeFromHistory(id: string): Promise<void> {
  return removeRecord(HISTORY_STORE, id);
}

export async function clearHistory(): Promise<void> {
  await Promise.all([clearStore(HISTORY_STORE), clearStore(EPISODE_STORE)]);
}
