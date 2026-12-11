"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { MovieCard } from "@/components/MovieCard";
import { EmptyState, LoadingState } from "@/components/StateViews";
import { searchAnime } from "@/lib/api/anilist";
import { searchMovies, searchTv } from "@/lib/api/tmdb";
import { hasValidTmdbKey } from "@/lib/config";
import type { MediaItem } from "@/lib/types";

type SearchTab = "all" | "movie" | "tv" | "anime";

function safeCall<T>(promise: Promise<T>, fallback: T): Promise<T> {
  return promise.catch(() => fallback);
}

export function SearchClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialQ = searchParams.get("q") || "";

  const [query, setQuery] = useState(initialQ);
  const [tab, setTab] = useState<SearchTab>("all");
  const [movies, setMovies] = useState<MediaItem[]>([]);
  const [tv, setTv] = useState<MediaItem[]>([]);
  const [anime, setAnime] = useState<MediaItem[]>([]);
  const [loading, setLoading] = useState(false);

  const tokenRef = useRef(0);
  const hasTmdb = hasValidTmdbKey();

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
      setMovies(mRes.results || []);
      setTv(tvRes.results || []);
      setAnime(aRes.results || []);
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
