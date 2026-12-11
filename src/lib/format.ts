import { CINEFLOW_CONFIG } from "./config";
import type { MediaItem, MediaSource, MediaType } from "./types";

export function stripHtml(str: string | null | undefined): string {
  if (str == null) return "";
  return String(str).replace(/<[^>]*>/g, "").trim();
}

export function titleOf(item: Record<string, unknown> | MediaItem | null | undefined): string {
  if (!item) return "Untitled";
  const rec = item as Record<string, unknown>;
  if (rec.title && typeof rec.title === "object") {
    const t = rec.title as { english?: string; romaji?: string; native?: string };
    return t.english || t.romaji || t.native || "Untitled";
  }
  return (
    (rec.title as string) ||
    (rec.name as string) ||
    (rec.romaji as string) ||
    (rec.english as string) ||
    "Untitled"
  );
}

export function formatYear(item: Record<string, unknown> | MediaItem | null | undefined): string {
  if (!item) return "";
  const rec = item as Record<string, unknown>;
  const startDate = rec.startDate as { year?: number } | undefined;
  const raw =
    rec.year ||
    rec.release_date ||
    rec.first_air_date ||
    (startDate && startDate.year) ||
    "";
  return raw ? String(raw).slice(0, 4) : "";
}

export function formatRating(item: Record<string, unknown> | MediaItem | null | undefined): string {
  if (!item) return "";
  const rec = item as Record<string, unknown>;
  if (typeof rec.rating === "number" && rec.rating > 0) {
    return rec.rating.toFixed(1);
  }
  if (typeof rec.vote_average === "number" && rec.vote_average > 0) {
    return rec.vote_average.toFixed(1);
  }
  if (typeof rec.averageScore === "number" && rec.averageScore > 0) {
    return (rec.averageScore / 10).toFixed(1);
  }
  return "";
}

export function formatDuration(seconds: number): string {
  const total = Math.max(0, Math.floor(Number(seconds) || 0));
  if (!total) return "";
  const hours = Math.floor(total / 3600);
  const mins = Math.floor((total % 3600) / 60);
  if (hours > 0) return `${hours}h ${mins}m`;
  return `${mins}m`;
}

export function formatTime(seconds: number): string {
  const total = Math.max(0, Math.floor(Number(seconds) || 0));
  const hours = Math.floor(total / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  const mm = mins < 10 ? `0${mins}` : String(mins);
  const ss = secs < 10 ? `0${secs}` : String(secs);
  return hours > 0 ? `${hours}:${mm}:${ss}` : `${mins}:${ss}`;
}

export function formatBytes(bytes: number): string {
  const n = Number(bytes) || 0;
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(2)} MB`;
}

export function contentKey(
  source: MediaSource | string | undefined,
  mediaType: MediaType | string | undefined,
  id: number | string
): string {
  const src = source || "tmdb";
  const type = mediaType || "movie";
  return `${src}:${type}:${String(id)}`;
}

export function episodeKey(
  source: MediaSource | string | undefined,
  showId: number | string,
  season: number,
  episode: number
): string {
  const src = source || "tmdb";
  return `${src}:tv:${String(showId)}:s${String(season)}:e${String(episode)}`;
}

export function appendUniqueMedia(
  existing: MediaItem[],
  incoming: MediaItem[]
): MediaItem[] {
  const seen = new Set(
    existing.map(
      (item) => `${item.source}:${item.mediaType}:${item.contentId ?? item.id}`
    )
  );
  const merged = [...existing];
  for (const item of incoming) {
    const key = `${item.source}:${item.mediaType}:${item.contentId ?? item.id}`;
    if (!seen.has(key)) {
      seen.add(key);
      merged.push(item);
    }
  }
  return merged;
}

export function normalizeItem(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  item: any,
  mediaType?: MediaType,
  source?: MediaSource
): MediaItem {
  const inferredType: MediaType =
    mediaType ||
    item?.mediaType ||
    item?.media_type ||
    (item?.format && !item?.first_air_date && !item?.release_date
      ? "anime"
      : item?.first_air_date
      ? "tv"
      : "movie");

  const inferredSource: MediaSource =
    source ||
    item?.source ||
    (inferredType === "anime" && !item?.poster_path ? "anilist" : "tmdb");

  const posterPath: string =
    item?.posterPath ||
    item?.poster_path ||
    item?.coverImage?.extraLarge ||
    item?.coverImage?.large ||
    item?.coverImage?.medium ||
    "";

  const backdropPath: string =
    item?.backdropPath || item?.backdrop_path || item?.bannerImage || "";

  let posterUrl: string = item?.posterUrl || "";
  if (!posterUrl && posterPath) {
    posterUrl = posterPath.startsWith("http")
      ? posterPath
      : `${CINEFLOW_CONFIG.imageBase}${CINEFLOW_CONFIG.imageSize}${posterPath}`;
  }

  let backdropUrl: string = item?.backdropUrl || "";
  if (!backdropUrl && backdropPath) {
    backdropUrl = backdropPath.startsWith("http")
      ? backdropPath
      : `${CINEFLOW_CONFIG.imageBase}${CINEFLOW_CONFIG.backdropSize}${backdropPath}`;
  }

  let ratingNum = 0;
  if (typeof item?.rating === "number") ratingNum = item.rating;
  else if (typeof item?.vote_average === "number") ratingNum = item.vote_average;
  else if (typeof item?.averageScore === "number") ratingNum = item.averageScore / 10;

  const contentId = item?.contentId != null ? item.contentId : item?.id;

  const rawRuntime =
    item?.runtime ||
    (Array.isArray(item?.episode_run_time) && item.episode_run_time[0]) ||
    item?.duration ||
    null;

  const rawVideos = Array.isArray(item?.videos?.results)
    ? item.videos.results
    : [];
  const trailer =
    rawVideos.find(
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (v: any) => v?.site === "YouTube" && v?.type === "Trailer"
    ) ||
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    rawVideos.find((v: any) => v?.site === "YouTube" && v?.key);

  const rawCast = Array.isArray(item?.credits?.cast) ? item.credits.cast : [];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const cast = rawCast.slice(0, 12).map((c: any) => ({
    id: c.id,
    name: c.name || "Unknown",
    character: c.character || "",
    profilePath: c.profile_path || null,
  }));

  const rawCrew = Array.isArray(item?.credits?.crew) ? item.credits.crew : [];
  const directorObj = rawCrew.find(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (c: any) => c?.job === "Director"
  );
  const creatorObj =
    Array.isArray(item?.created_by) && item.created_by[0]
      ? item.created_by[0]
      : null;

  const rawStudios = Array.isArray(item?.studios?.nodes)
    ? // eslint-disable-next-line @typescript-eslint/no-explicit-any
      item.studios.nodes.map((s: any) => s?.name).filter(Boolean)
    : Array.isArray(item?.production_companies)
    ? // eslint-disable-next-line @typescript-eslint/no-explicit-any
      item.production_companies.slice(0, 3).map((s: any) => s?.name).filter(Boolean)
    : [];

  return {
    id: contentId,
    contentId,
    externalId: item?.externalId != null ? item.externalId : item?.id,
    idMal: item?.idMal || null,
    source: inferredSource,
    mediaType: inferredType,
    media_type: inferredType,
    title: titleOf(item),
    tagline: item?.tagline || "",
    overview: stripHtml(item?.overview || item?.description || ""),
    posterPath,
    backdropPath,
    posterUrl,
    backdropUrl,
    poster_path: item?.poster_path ?? null,
    backdrop_path: item?.backdrop_path ?? null,
    year: formatYear(item),
    releaseDate: item?.release_date || item?.first_air_date || "",
    rating: ratingNum,
    vote_average: item?.vote_average,
    averageScore: item?.averageScore,
    episodes: item?.number_of_episodes || item?.episodes || null,
    number_of_episodes: item?.number_of_episodes || item?.episodes || null,
    numberOfSeasons: item?.number_of_seasons || null,
    runtime: rawRuntime ? Number(rawRuntime) : null,
    status: item?.status || undefined,
    originalLanguage: item?.original_language
      ? String(item.original_language).toUpperCase()
      : undefined,
    trailerKey: item?.trailerKey ?? (trailer?.key || null),
    cast: item?.cast || cast,
    director: item?.director || directorObj?.name || creatorObj?.name || "",
    studios: item?.studios_list || (Array.isArray(item?.studios) ? item.studios : rawStudios),
    homepage: item?.homepage || "",
    siteUrl: item?.siteUrl || "",
    watchProviders: item?.["watch/providers"]?.results || item?.watchProviders || undefined,
    streamingLinks: Array.isArray(item?.externalLinks)
      ? item.externalLinks
      : Array.isArray(item?.streamingLinks)
      ? item.streamingLinks
      : undefined,
    seasons: item?.seasons || null,
    genres: item?.genres || item?.genre_ids || [],
    recommendations: item?.recommendations,
    similar: item?.similar,
    progress: typeof item?.progress === "number" ? item.progress : null,
    season: item?.season ?? null,
    episode: item?.episode ?? null,
    raw: item,
  };
}
