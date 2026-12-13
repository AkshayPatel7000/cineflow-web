import { CINEFLOW_CONFIG, hasValidTmdbKey } from "../config";
import { getOrFetch, TTL_DETAILS, TTL_TRENDING } from "../cache";
import { normalizeItem } from "../format";
import { fetchWithRetry } from "../network";
import type { GenreItem, MediaItem, MediaType, PagedResponse, SeasonData } from "../types";

function buildTmdbUrl(
  path: string,
  params?: Record<string, string | number | boolean | undefined | null>
): string {
  const cleanPath = path.startsWith("/") ? path : `/${path}`;
  const isBrowser = typeof window !== "undefined";

  const url = isBrowser
    ? new URL(`/api/tmdb${cleanPath}`, window.location.origin)
    : new URL(`${CINEFLOW_CONFIG.tmdbBaseUrl}${cleanPath}`);

  if (!isBrowser) {
    url.searchParams.set("api_key", CINEFLOW_CONFIG.tmdbApiKey || "");
  }
  url.searchParams.set("language", CINEFLOW_CONFIG.tmdbLanguage || "en-US");

  if (params) {
    for (const [key, val] of Object.entries(params)) {
      if (val !== undefined && val !== null && val !== "") {
        url.searchParams.set(key, String(val));
      }
    }
  }
  return url.toString();
}

async function fetchJsonWithRetry<T>(url: string): Promise<T> {
  const res = await fetchWithRetry(
    url,
    { method: "GET", headers: { Accept: "application/json" } },
    { retries: 1, baseDelayMs: 500, timeoutMs: 12000 }
  );
  if (!res.ok) {
    throw new Error(`TMDB request failed (${res.status})`);
  }
  return (await res.json()) as T;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function normalizeTmdbItem(item: any, fallbackType?: MediaType): MediaItem {
  if (!item || typeof item !== "object") return item;
  const mediaType: MediaType =
    item.media_type || item.mediaType || fallbackType || (item.first_air_date ? "tv" : "movie");
  const normalized = normalizeItem(item, mediaType, "tmdb");
  return {
    ...normalized,
    source: "tmdb",
    externalId: item.id,
    mediaType,
    media_type: mediaType,
  };
}

function normalizePagedResponse(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  data: any,
  fallbackType?: MediaType
): PagedResponse<MediaItem> {
  if (!data || !Array.isArray(data.results)) {
    return { page: 1, total_pages: 1, total_results: 0, results: [] };
  }
  return {
    ...data,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    results: data.results.map((item: any) => normalizeTmdbItem(item, fallbackType)),
  };
}

async function request<T>(
  path: string,
  options: {
    params?: Record<string, string | number | boolean | undefined | null>;
    cacheKey?: string;
    ttlKind?: "trending" | "details";
    ttlMs?: number;
    skipCache?: boolean;
  } = {}
): Promise<T> {
  if (!hasValidTmdbKey()) {
    throw new Error("TMDB API key is missing. Set NEXT_PUBLIC_TMDB_API_KEY in .env.local.");
  }

  const params = options.params || {};
  const url = buildTmdbUrl(path, params);
  const cacheKey = options.cacheKey || `tmdb:${path}:${JSON.stringify(params)}`;
  const ttl =
    options.ttlMs || (options.ttlKind === "details" ? TTL_DETAILS : TTL_TRENDING);

  const fetcher = () => fetchJsonWithRetry<T>(url);

  if (!options.skipCache) {
    return getOrFetch<T>(cacheKey, fetcher, ttl, true);
  }
  return fetcher();
}

export async function getTrending(
  mediaType: "all" | "movie" | "tv" = "all",
  timeWindow: "day" | "week" = "week",
  page = 1
): Promise<PagedResponse<MediaItem>> {
  const data = await request(`/trending/${mediaType}/${timeWindow}`, {
    params: { page },
    cacheKey: `tmdb:trending:${mediaType}:${timeWindow}:${page}`,
    ttlKind: "trending",
  });
  return normalizePagedResponse(data, mediaType === "all" ? undefined : mediaType);
}

export async function getPopularMovies(page = 1): Promise<PagedResponse<MediaItem>> {
  const data = await request("/movie/popular", {
    params: { page },
    cacheKey: `tmdb:movie:popular:${page}`,
    ttlKind: "trending",
  });
  return normalizePagedResponse(data, "movie");
}

export async function getNowPlayingMovies(page = 1): Promise<PagedResponse<MediaItem>> {
  const data = await request("/movie/now_playing", {
    params: { page },
    cacheKey: `tmdb:movie:now_playing:${page}`,
    ttlKind: "trending",
  });
  return normalizePagedResponse(data, "movie");
}

export async function getUpcomingMovies(page = 1): Promise<PagedResponse<MediaItem>> {
  const data = await request("/movie/upcoming", {
    params: { page },
    cacheKey: `tmdb:movie:upcoming:${page}`,
    ttlKind: "trending",
  });
  return normalizePagedResponse(data, "movie");
}

export async function getTopRatedMovies(page = 1): Promise<PagedResponse<MediaItem>> {
  const data = await request("/movie/top_rated", {
    params: { page },
    cacheKey: `tmdb:movie:top_rated:${page}`,
    ttlKind: "trending",
  });
  return normalizePagedResponse(data, "movie");
}

export interface DiscoverFilters {
  page?: number;
  sort?: string;
  genre?: string;
  year?: string;
  rating?: string;
  language?: string;
  includeAdult?: boolean;
  watchProvider?: string;
  watchRegion?: string;
}

export async function discoverMovies(
  filters: DiscoverFilters = {}
): Promise<PagedResponse<MediaItem>> {
  const params = {
    page: filters.page || 1,
    sort_by: filters.sort || "popularity.desc",
    with_genres: filters.genre || "",
    primary_release_year: filters.year || "",
    "vote_average.gte": filters.rating || "",
    with_original_language: filters.language || "",
    include_adult: filters.includeAdult ? "true" : "false",
    with_watch_providers: filters.watchProvider || "",
    watch_region: filters.watchProvider ? filters.watchRegion || "IN" : "",
  };
  const data = await request("/discover/movie", {
    params,
    cacheKey: `tmdb:discover:movie:${JSON.stringify(params)}`,
    ttlKind: "trending",
  });
  return normalizePagedResponse(data, "movie");
}

export async function searchMovies(
  query: string,
  page = 1
): Promise<PagedResponse<MediaItem>> {
  const q = String(query || "").trim();
  if (!q) return { page: 1, results: [], total_results: 0, total_pages: 0 };
  const data = await request("/search/movie", {
    params: { query: q, page, include_adult: "false" },
    cacheKey: `tmdb:search:movie:${q.toLowerCase()}:${page}`,
    ttlKind: "trending",
  });
  return normalizePagedResponse(data, "movie");
}

export async function getMovieDetails(id: string | number): Promise<MediaItem> {
  const data = await request(`/movie/${encodeURIComponent(String(id))}`, {
    params: { append_to_response: "credits,videos,similar,watch/providers" },
    cacheKey: `tmdb:movie:v2:${id}`,
    ttlKind: "details",
  });
  return normalizeTmdbItem(data, "movie");
}

export async function getMovieGenres(): Promise<GenreItem[]> {
  const data = await request<{ genres?: GenreItem[] }>("/genre/movie/list", {
    cacheKey: "tmdb:genres:movie",
    ttlKind: "details",
  });
  return data?.genres || [];
}

export async function getPopularTv(page = 1): Promise<PagedResponse<MediaItem>> {
  const data = await request("/tv/popular", {
    params: { page },
    cacheKey: `tmdb:tv:popular:${page}`,
    ttlKind: "trending",
  });
  return normalizePagedResponse(data, "tv");
}

export async function getTopRatedTv(page = 1): Promise<PagedResponse<MediaItem>> {
  const data = await request("/tv/top_rated", {
    params: { page },
    cacheKey: `tmdb:tv:top_rated:${page}`,
    ttlKind: "trending",
  });
  return normalizePagedResponse(data, "tv");
}

export async function getOnTheAirTv(page = 1): Promise<PagedResponse<MediaItem>> {
  const data = await request("/tv/on_the_air", {
    params: { page },
    cacheKey: `tmdb:tv:on_the_air:${page}`,
    ttlKind: "trending",
  });
  return normalizePagedResponse(data, "tv");
}

export async function discoverTv(
  filters: DiscoverFilters = {}
): Promise<PagedResponse<MediaItem>> {
  const params = {
    page: filters.page || 1,
    sort_by: filters.sort || "popularity.desc",
    with_genres: filters.genre || "",
    first_air_date_year: filters.year || "",
    "vote_average.gte": filters.rating || "",
    with_original_language: filters.language || "",
    with_watch_providers: filters.watchProvider || "",
    watch_region: filters.watchProvider ? filters.watchRegion || "IN" : "",
  };
  const data = await request("/discover/tv", {
    params,
    cacheKey: `tmdb:discover:tv:${JSON.stringify(params)}`,
    ttlKind: "trending",
  });
  return normalizePagedResponse(data, "tv");
}

export async function searchTv(
  query: string,
  page = 1
): Promise<PagedResponse<MediaItem>> {
  const q = String(query || "").trim();
  if (!q) return { page: 1, results: [], total_results: 0, total_pages: 0 };
  const data = await request("/search/tv", {
    params: { query: q, page, include_adult: "false" },
    cacheKey: `tmdb:search:tv:${q.toLowerCase()}:${page}`,
    ttlKind: "trending",
  });
  return normalizePagedResponse(data, "tv");
}

export async function getTvDetails(id: string | number): Promise<MediaItem> {
  const data = await request(`/tv/${encodeURIComponent(String(id))}`, {
    params: { append_to_response: "credits,videos,similar,watch/providers" },
    cacheKey: `tmdb:tv:v2:${id}`,
    ttlKind: "details",
  });
  return normalizeTmdbItem(data, "tv");
}

export async function getTvSeason(
  id: string | number,
  seasonNumber = 1
): Promise<SeasonData> {
  return request<SeasonData>(
    `/tv/${encodeURIComponent(String(id))}/season/${encodeURIComponent(String(seasonNumber))}`,
    {
      cacheKey: `tmdb:tv:${id}:season:${seasonNumber}`,
      ttlKind: "details",
    }
  );
}

export async function getTvGenres(): Promise<GenreItem[]> {
  const data = await request<{ genres?: GenreItem[] }>("/genre/tv/list", {
    cacheKey: "tmdb:genres:tv",
    ttlKind: "details",
  });
  return data?.genres || [];
}

export interface TmdbCollectionSummary {
  id: number;
  name: string;
  overview?: string;
  poster_path?: string | null;
  backdrop_path?: string | null;
}

export interface TmdbCollectionDetails {
  id: number;
  name: string;
  overview?: string;
  parts: MediaItem[];
}

export async function searchCollections(
  query: string
): Promise<TmdbCollectionSummary[]> {
  const q = String(query || "").trim();
  if (!q) return [];
  const data = await request<{ results?: TmdbCollectionSummary[] }>(
    "/search/collection",
    {
      params: { query: q, page: 1, include_adult: "false" },
      cacheKey: `tmdb:search:collection:${q.toLowerCase()}`,
      ttlKind: "trending",
    }
  );
  return data?.results || [];
}

export async function getCollectionDetails(
  id: string | number
): Promise<TmdbCollectionDetails | null> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const data = await request<any>(`/collection/${encodeURIComponent(String(id))}`, {
    cacheKey: `tmdb:collection:${id}`,
    ttlKind: "details",
  });
  if (!data || !data.id) return null;
  const parts = Array.isArray(data.parts)
    ? data.parts.map((p: unknown) => normalizeTmdbItem(p, "movie"))
    : [];
  return {
    id: data.id,
    name: data.name || "Collection",
    overview: data.overview || "",
    parts,
  };
}
