import { cache } from "react";
import { CINEFLOW_CONFIG, hasValidTmdbKey } from "./config";
import { stripHtml } from "./format";
import type { MediaSource, MediaType } from "./types";

export interface ServerDetailMeta {
  title: string;
  description: string;
  imageUrl?: string;
  year?: string;
  rating?: number;
  mediaType: MediaType;
  genres: string[];
}

export const fetchServerDetailMeta = cache(
  async (
    source: MediaSource,
    mediaType: MediaType,
    id: string
  ): Promise<ServerDetailMeta | null> => {
    if (!id) return null;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 2500);

    try {
      if (mediaType === "anime" || source === "anilist") {
        const numericId = Number(id);
        if (!numericId) return null;
        const res = await fetch(CINEFLOW_CONFIG.anilistUrl, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify({
            query: `query ($id: Int) {
              Media(id: $id, type: ANIME, isAdult: false) {
                title { english romaji native }
                description(asHtml: false)
                bannerImage
                coverImage { extraLarge large }
                seasonYear
                averageScore
                genres
              }
            }`,
            variables: { id: numericId },
          }),
          signal: controller.signal,
          next: { revalidate: 3600 },
        });
        if (!res.ok) return null;
        const json = await res.json();
        const m = json?.data?.Media;
        if (!m) return null;

        return {
          title: m.title?.english || m.title?.romaji || m.title?.native || "Anime",
          description:
            stripHtml(m.description || "").slice(0, 180) ||
            "Discover anime details, episodes, and recommendations on CineFlow.",
          imageUrl: m.bannerImage || m.coverImage?.extraLarge || m.coverImage?.large,
          year: m.seasonYear ? String(m.seasonYear) : undefined,
          rating: m.averageScore
            ? Number((m.averageScore / 10).toFixed(1))
            : undefined,
          mediaType: "anime",
          genres: Array.isArray(m.genres) ? m.genres : [],
        };
      }

      if (!hasValidTmdbKey()) return null;
      const endpoint = mediaType === "tv" ? "tv" : "movie";
      const url = `${CINEFLOW_CONFIG.tmdbBaseUrl}/${endpoint}/${encodeURIComponent(
        id
      )}?api_key=${encodeURIComponent(
        CINEFLOW_CONFIG.tmdbApiKey
      )}&language=${encodeURIComponent(CINEFLOW_CONFIG.tmdbLanguage)}`;
      const res = await fetch(url, {
        signal: controller.signal,
        next: { revalidate: 3600 },
      });
      if (!res.ok) return null;
      const data = await res.json();

      const title = data.title || data.name || "CineFlow Title";
      const backdrop = data.backdrop_path
        ? `${CINEFLOW_CONFIG.imageBase}w1280${data.backdrop_path}`
        : data.poster_path
        ? `${CINEFLOW_CONFIG.imageBase}w500${data.poster_path}`
        : undefined;
      const date = data.release_date || data.first_air_date || "";

      return {
        title,
        description:
          stripHtml(data.overview || "").slice(0, 180) ||
          "Explore overview, cast, episodes, and recommendations on CineFlow.",
        imageUrl: backdrop,
        year: date ? String(date).slice(0, 4) : undefined,
        rating:
          typeof data.vote_average === "number" && data.vote_average > 0
            ? Number(data.vote_average.toFixed(1))
            : undefined,
        mediaType: endpoint,
        genres: Array.isArray(data.genres)
          ? data.genres.map((g: { name?: string }) => g.name).filter(Boolean)
          : [],
      };
    } catch {
      return null;
    } finally {
      clearTimeout(timer);
    }
  }
);
