export const APP_VERSION = process.env.NEXT_PUBLIC_APP_VERSION || "1.0.0";

export const CINEFLOW_CONFIG = {
  version: APP_VERSION,
  tmdbApiKey:
    process.env.NEXT_PUBLIC_TMDB_API_KEY || "6391b7b05ac7c73cbc4ae9449c259979",
  tmdbBaseUrl: "https://api.themoviedb.org/3",
  tmdbLanguage: "en-US",
  anilistUrl: "https://graphql.anilist.co",
  imageBase: "https://image.tmdb.org/t/p/",
  imageSize: "w500",
  backdropSize: "original",
  vidly: {
    origin: "https://vidly.pro",
    theme: "slate",
    accent: "b89b72",
    autoplay: 0,
    movieTemplate: "/movie/{id}",
    tvTemplate: "/embed/tv/{id}/{season}/{episode}",
    animeTemplate: "/anime/{id}/{episode}/{audio}",
  },
  cache: {
    trendingTtlMs: 6 * 60 * 60 * 1000, // 6 hours
    detailsTtlMs: 24 * 60 * 60 * 1000, // 24 hours
  },
  db: {
    name: "CineFlowDB",
    version: 1,
  },
} as const;

export function hasValidTmdbKey(): boolean {
  const key = CINEFLOW_CONFIG.tmdbApiKey;
  return Boolean(key && key !== "ADD_YOUR_TMDB_V3_API_KEY");
}
