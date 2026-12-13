import { CINEFLOW_CONFIG } from "../config";
import { getOrFetch, TTL_DETAILS, TTL_TRENDING } from "../cache";
import { normalizeItem, stripHtml } from "../format";
import { fetchWithRetry } from "../network";
import type { MediaItem, PagedResponse } from "../types";

const MEDIA_FIELDS = `
  id
  idMal
  title { romaji english native }
  description(asHtml: false)
  coverImage { extraLarge large medium color }
  bannerImage
  genres
  episodes
  duration
  season
  seasonYear
  startDate { year month day }
  averageScore
  status
  format
`;

const DETAILS_FIELDS = `
  ${MEDIA_FIELDS}
  siteUrl
  studios(isMain: true) { nodes { id name } }
  externalLinks { id url site type color icon }
  streamingEpisodes { title thumbnail url }
  recommendations(perPage: 10, sort: RATING_DESC) {
    nodes {
      mediaRecommendation {
        id idMal title { romaji english } coverImage { large medium } bannerImage averageScore startDate { year } episodes format
      }
    }
  }
`;

const PAGE_QUERY = `
  query ($page: Int, $perPage: Int, $sort: [MediaSort], $genre: String, $season: MediaSeason, $seasonYear: Int, $search: String) {
    Page(page: $page, perPage: $perPage) {
      pageInfo { total currentPage lastPage hasNextPage perPage }
      media(type: ANIME, isAdult: false, sort: $sort, genre: $genre, season: $season, seasonYear: $seasonYear, search: $search) {
        ${MEDIA_FIELDS}
      }
    }
  }
`;

const DETAILS_QUERY = `
  query ($id: Int) {
    Media(id: $id, type: ANIME, isAdult: false) {
      ${DETAILS_FIELDS}
    }
  }
`;

const GENRES_QUERY = "query { GenreCollection }";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function normalizeAnimeItem(media: any): MediaItem {
  if (!media || typeof media !== "object") return media;
  const title =
    media.title?.english || media.title?.romaji || media.title?.native || "Untitled";
  const overview = stripHtml(media.description || "");
  const posterUrl =
    media.coverImage?.extraLarge ||
    media.coverImage?.large ||
    media.coverImage?.medium ||
    "";
  const backdropUrl = media.bannerImage || posterUrl || "";
  const year = media.seasonYear || media.startDate?.year || "";
  const voteAverage = media.averageScore
    ? Number((media.averageScore / 10).toFixed(1))
    : 0;

  const base = {
    ...media,
    id: media.id,
    externalId: media.id,
    idMal: media.idMal || null,
    source: "anilist" as const,
    mediaType: "anime" as const,
    media_type: "anime" as const,
    title,
    overview,
    posterPath: posterUrl,
    backdropPath: backdropUrl,
    posterUrl,
    backdropUrl,
    vote_average: voteAverage,
    year: year ? String(year) : "",
    number_of_episodes: media.episodes || null,
  };

  const normalized = normalizeItem(base, "anime", "anilist");
  return {
    ...normalized,
    source: "anilist",
    externalId: media.id,
    idMal: media.idMal || null,
    mediaType: "anime",
    media_type: "anime",
  };
}

async function graphql<T>(
  query: string,
  variables: Record<string, unknown>,
  cacheKey: string,
  ttlKind: "trending" | "details" = "trending"
): Promise<T> {
  const url =
    typeof window !== "undefined"
      ? "/api/anilist"
      : CINEFLOW_CONFIG.anilistUrl || "https://graphql.anilist.co";
  const fetcher = async (): Promise<T> => {
    const res = await fetchWithRetry(
      url,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({ query, variables }),
      },
      { retries: 1, baseDelayMs: 500, timeoutMs: 12000 }
    );
    if (!res.ok) {
      throw new Error(`AniList request failed (${res.status})`);
    }
    const json = (await res.json()) as {
      data?: T;
      errors?: Array<{ message?: string }>;
    };
    if (json.errors?.length) {
      throw new Error(json.errors[0].message || "AniList GraphQL error");
    }
    return json.data as T;
  };

  const ttl = ttlKind === "details" ? TTL_DETAILS : TTL_TRENDING;
  return getOrFetch<T>(cacheKey, fetcher, ttl, true);
}

export interface AnimeQueryOptions {
  page?: number;
  perPage?: number;
  sort?: string | string[];
  genre?: string;
  season?: string;
  seasonYear?: number;
  search?: string;
}

export async function queryAnimePage(
  opts: AnimeQueryOptions = {}
): Promise<PagedResponse<MediaItem>> {
  const vars: Record<string, unknown> = {
    page: opts.page || 1,
    perPage: opts.perPage || 20,
    sort: Array.isArray(opts.sort)
      ? opts.sort
      : opts.sort
      ? [opts.sort]
      : ["POPULARITY_DESC"],
  };
  if (opts.genre) vars.genre = opts.genre;
  if (opts.season) vars.season = opts.season;
  if (opts.seasonYear) vars.seasonYear = Number(opts.seasonYear);
  if (opts.search) vars.search = String(opts.search).trim();

  const key = `anilist:page:${JSON.stringify(vars)}`;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const data = await graphql<{ Page?: { pageInfo?: any; media?: any[] } }>(
    PAGE_QUERY,
    vars,
    key,
    "trending"
  );
  const pageData = data?.Page || { pageInfo: {}, media: [] };
  return {
    pageInfo: pageData.pageInfo || {},
    results: (pageData.media || []).map(normalizeAnimeItem),
  };
}

export function getTrendingAnime(page = 1, perPage = 20): Promise<PagedResponse<MediaItem>> {
  return queryAnimePage({ page, perPage, sort: ["TRENDING_DESC"] });
}

export function getPopularAnime(page = 1, perPage = 20): Promise<PagedResponse<MediaItem>> {
  return queryAnimePage({ page, perPage, sort: ["POPULARITY_DESC"] });
}

export function discoverAnime(filters: {
  page?: number;
  perPage?: number;
  sort?: string | string[];
  genre?: string;
  season?: string;
  year?: number;
  seasonYear?: number;
  search?: string;
} = {}): Promise<PagedResponse<MediaItem>> {
  const sortMap: Record<string, string[]> = {
    trending: ["TRENDING_DESC"],
    popularity: ["POPULARITY_DESC"],
    rating: ["SCORE_DESC"],
    newest: ["START_DATE_DESC"],
  };
  const sort = Array.isArray(filters.sort)
    ? filters.sort
    : (filters.sort && sortMap[filters.sort]) ||
      (filters.sort ? [filters.sort] : ["POPULARITY_DESC"]);

  return queryAnimePage({
    page: filters.page || 1,
    perPage: filters.perPage || 24,
    sort,
    genre: filters.genre || undefined,
    season: filters.season || undefined,
    seasonYear: filters.year || filters.seasonYear || undefined,
    search: filters.search || undefined,
  });
}

export function searchAnime(
  query: string,
  page = 1,
  perPage = 20
): Promise<PagedResponse<MediaItem>> {
  const q = String(query || "").trim();
  if (!q) return Promise.resolve({ pageInfo: {}, results: [] });
  return queryAnimePage({
    search: q,
    page,
    perPage,
    sort: ["SEARCH_MATCH"],
  });
}

export async function getAnimeDetails(id: string | number): Promise<MediaItem> {
  const numericId = Number(id);
  if (!numericId) throw new Error("Invalid AniList ID");
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const data = await graphql<{ Media?: any }>(
    DETAILS_QUERY,
    { id: numericId },
    `anilist:anime:v2:${numericId}`,
    "details"
  );
  if (!data?.Media) throw new Error("Anime not found");
  const normalized = normalizeAnimeItem(data.Media);
  if (Array.isArray(data.Media.recommendations?.nodes)) {
    normalized.recommendations = data.Media.recommendations.nodes
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      .map((n: any) =>
        n?.mediaRecommendation ? normalizeAnimeItem(n.mediaRecommendation) : null
      )
      .filter(Boolean) as MediaItem[];
  }
  return normalized;
}

export async function getAnimeGenres(): Promise<string[]> {
  const data = await graphql<{ GenreCollection?: string[] }>(
    GENRES_QUERY,
    {},
    "anilist:genres",
    "details"
  );
  return data?.GenreCollection || [];
}
