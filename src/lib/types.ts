export type MediaType = "movie" | "tv" | "anime";
export type MediaSource = "tmdb" | "anilist";
export type ThemeMode = "cinematic" | "amoled" | "slate";
export type SubtitleSize = "small" | "medium" | "large";

export interface GenreItem {
  id: number | string;
  name: string;
}

export interface CastMember {
  id: number | string;
  name: string;
  character?: string;
  profilePath?: string | null;
}

export interface WatchProviderEntry {
  provider_id: number;
  provider_name: string;
  logo_path?: string | null;
  display_priority?: number;
}

export interface WatchProviderRegion {
  link?: string;
  flatrate?: WatchProviderEntry[];
  free?: WatchProviderEntry[];
  ads?: WatchProviderEntry[];
  rent?: WatchProviderEntry[];
  buy?: WatchProviderEntry[];
}

export interface ExternalStreamingLink {
  id?: number;
  url: string;
  site: string;
  type?: string;
  color?: string | null;
  icon?: string | null;
}

export interface EpisodeData {
  id?: number;
  episode_number: number;
  season_number?: number;
  name?: string;
  overview?: string;
  still_path?: string | null;
  thumbnail?: string;
  air_date?: string;
  runtime?: number | null;
}

export interface SeasonSummary {
  id?: number;
  season_number: number;
  name?: string;
  episode_count?: number;
  poster_path?: string | null;
}

export interface SeasonData {
  id?: number;
  season_number: number;
  name?: string;
  episodes: EpisodeData[];
}

export interface MediaItem {
  id: number | string;
  contentId: number | string;
  externalId: number | string;
  idMal?: number | null;
  source: MediaSource;
  mediaType: MediaType;
  media_type?: MediaType;
  title: string;
  name?: string;
  tagline?: string;
  overview: string;
  posterPath: string;
  backdropPath: string;
  posterUrl: string;
  backdropUrl: string;
  poster_path?: string | null;
  backdrop_path?: string | null;
  year: string;
  releaseDate?: string;
  rating: number;
  vote_average?: number;
  averageScore?: number;
  episodes?: number | null;
  number_of_episodes?: number | null;
  numberOfSeasons?: number | null;
  runtime?: number | null;
  status?: string;
  originalLanguage?: string;
  trailerKey?: string | null;
  cast?: CastMember[];
  director?: string;
  studios?: string[];
  homepage?: string;
  siteUrl?: string;
  watchProviders?: Record<string, WatchProviderRegion>;
  streamingLinks?: ExternalStreamingLink[];
  seasons?: SeasonSummary[] | null;
  genres?: Array<GenreItem | string | number>;
  recommendations?: MediaItem[];
  similar?: { results?: MediaItem[] };
  progress?: number | null;
  season?: number | null;
  episode?: number | null;
  raw?: Record<string, unknown>;
}

export interface PagedResponse<T> {
  page?: number;
  total_pages?: number;
  total_results?: number;
  pageInfo?: {
    total?: number;
    currentPage?: number;
    lastPage?: number;
    hasNextPage?: boolean;
    perPage?: number;
  };
  results: T[];
}

export interface HistoryRecord {
  id: string;
  source: MediaSource;
  contentId: number | string;
  externalId: number | string;
  mediaType: MediaType;
  media_type: MediaType;
  title: string;
  posterPath: string;
  backdropPath: string;
  season: number | null;
  episode: number | null;
  currentTime: number;
  duration: number;
  progress: number;
  completed: boolean;
  updatedAt: number;
}

export interface EpisodeProgressRecord {
  id: string;
  source: MediaSource;
  showId: number | string;
  mediaType: MediaType;
  season: number;
  episode: number;
  currentTime: number;
  duration: number;
  progress: number;
  completed: boolean;
  updatedAt: number;
}

export interface WatchlistRecord {
  id: string;
  source: MediaSource;
  type: MediaType;
  mediaType: MediaType;
  media_type: MediaType;
  contentId: number | string;
  externalId: number | string;
  idMal?: number | null;
  title: string;
  posterPath: string;
  backdropPath: string;
  posterUrl: string;
  backdropUrl: string;
  year: string;
  rating: number;
  addedAt: number;
}

export interface UserSettings {
  id: "user_settings";
  theme: ThemeMode;
  autoplay: boolean;
  showAdultContent: boolean;
  defaultAudio: "original" | "dub";
  subtitleSize: SubtitleSize;
  animationEnabled: boolean;
}

export interface PlayOptions {
  mediaType?: MediaType;
  season?: number;
  episode?: number;
  episodeTitle?: string;
  startTime?: number;
  audio?: "sub" | "dub";
  autoplay?: boolean;
  mode?: "embed" | "new-tab";
  onClose?: () => void;
}
