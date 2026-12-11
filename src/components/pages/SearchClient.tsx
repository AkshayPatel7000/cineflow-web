"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { MovieCard } from "@/components/MovieCard";
import { EmptyState, LoadingState } from "@/components/StateViews";
import { searchAnime } from "@/lib/api/anilist";
import { searchMovies, searchTv } from "@/lib/api/tmdb";
import { hasValidTmdbKey } from "@/lib/config";
import type { MediaItem } from "@/lib/types";
import { getViewCache, setViewCache } from "@/lib/view-cache";

type SearchTab = "all" | "movie" | "tv" | "anime";

interface SearchSnap {
  query: string;
  tab: SearchTab;
  movies: MediaItem[];
  tv: MediaItem[];
  anime: MediaItem[];
}

function safeCall<T>(promise: Promise<T>, fallback: T): Promise<T> {
  return promise.catch(() => fallback);
}

export function SearchClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const urlQ = searchParams.get("q") || "";
  const savedSnap = getViewCache<SearchSnap>("search:last");

  const initialQuery = urlQ || savedSnap?.query || "";
  const queryKey = initialQuery.trim().toLowerCase();
  const cachedByQuery = queryKey
    ? getViewCache<{ movies: MediaItem[]; tv: MediaItem[]; anime: MediaItem[] }>(
        `search:res:${queryKey}`
      )
    : null;

  const [query, setQuery] = useState(initialQuery);
  const [tab, setTab] = useState<SearchTab>(() => savedSnap?.tab || "all");
  const [movies, setMovies] = useState<MediaItem[]>(
    () => cachedByQuery?.movies || []
  );
  const [tv, setTv] = useState<MediaItem[]>(() => cachedByQuery?.tv || []);
  const [anime, setAnime] = useState<MediaItem[]>(
    () => cachedByQuery?.anime || []
  );
  const [loading, setLoading] = useState(false);

  const tokenRef = useRef(0);
  const hasTmdb = hasValidTmdbKey();

  useEffect(() => {
    setViewCache<SearchSnap>("search:last", { query, tab, movies, tv, anime });
  }, [query, tab, movies, tv, anime]);

  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      Promise.resolve().then(() => {
        setMovies([]);
        setTv([]);
        setAnime([]);
        setLoading(false);
      });
      return;
    }

    const resKey = `search:res:${trimmed.toLowerCase()}`;
    const cached = getViewCache<{
      movies: MediaItem[];
      tv: MediaItem[];
      anime: MediaItem[];
    }>(resKey);

    if (cached) {
      Promise.resolve().then(() => {
        setMovies(cached.movies);
        setTv(cached.tv);
        setAnime(cached.anime);
        setLoading(false);
      });
      return;
    }

    const timer = setTimeout(async () => {
      const token = ++tokenRef.current;
      setLoading(true);

      const [mRes, tvRes, aRes] = await Promise.all([
        hasTmdb
          ? safeCall(searchMovies(trimmed, 1), { results: [] })
          : Promise.resolve({ results: [] }),
        hasTmdb
          ? safeCall(searchTv(trimmed, 1), { results: [] })
          : Promise.resolve({ results: [] }),
        safeCall(searchAnime(trimmed, 1, 15), { results: [] }),
      ]);

      if (token !== tokenRef.current) return;
      const nextMovies = mRes.results || [];
      const nextTv = tvRes.results || [];
      const nextAnime = aRes.results || [];
      setViewCache(resKey, {
        movies: nextMovies,
        tv: nextTv,
        anime: nextAnime,
      });
      setMovies(nextMovies);
      setTv(nextTv);
      setAnime(nextAnime);
      setLoading(false);
    }, 400);

    return () => clearTimeout(timer);
  }, [query, hasTmdb]);

  const handleQueryChange = (val: string) => {
    setQuery(val);
    const trimmed = val.trim();
    router.replace(trimmed ? `/search?q=${encodeURIComponent(trimmed)}` : "/search", {
      scroll: false,
    });
  };

  let visibleList: MediaItem[] = [];
  if (tab === "all" || tab === "movie") visibleList = visibleList.concat(movies);
  if (tab === "all" || tab === "tv") visibleList = visibleList.concat(tv);
  if (tab === "all" || tab === "anime") visibleList = visibleList.concat(anime);

  return (
    <div className="screen-container">
      <div className="screen-header">
        <h1 className="screen-title">Find something to watch</h1>
      </div>

      <div className="search-input-wrap">
        <input
          type="search"
          className="search-input"
          placeholder="Search movies, TV shows and anime…"
          autoComplete="off"
          autoFocus
          value={query}
          onChange={(e) => handleQueryChange(e.target.value)}
        />
        {query && (
          <button
            type="button"
            className="secondary-button"
            onClick={() => handleQueryChange("")}
          >
            Clear
          </button>
        )}
      </div>

      <div className="search-tabs">
        {(
          [
            { id: "all", label: "All" },
            { id: "movie", label: "Movies" },
            { id: "tv", label: "TV Shows" },
            { id: "anime", label: "Anime" },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            className={`chip-button${tab === t.id ? " is-selected" : ""}`}
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      {!query.trim() ? (
        <EmptyState
          title="Search CineFlow"
          subtitle="Type a movie, TV show, or anime title above."
        />
      ) : loading ? (
        <LoadingState message={`Searching for "${query.trim()}"…`} />
      ) : !visibleList.length ? (
        <EmptyState
          title="No titles found"
          subtitle="Try a different search term or category."
        />
      ) : (
        <div className="poster-grid">
          {visibleList.map((item) => (
            <MovieCard
              key={`${item.source}:${item.mediaType}:${item.contentId ?? item.id}`}
              item={item}
            />
          ))}
        </div>
      )}
    </div>
  );
}
