"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useCineFlow } from "@/components/CineFlowProvider";
import { ClockIcon, CloseIcon, MicIcon, SearchIcon } from "@/components/Icons";
import { MovieCard } from "@/components/MovieCard";
import { EmptyState, LoadingState } from "@/components/StateViews";
import { searchAnime } from "@/lib/api/anilist";
import { searchMovies, searchTv } from "@/lib/api/tmdb";
import { hasValidTmdbKey } from "@/lib/config";
import { useVoiceSearch } from "@/lib/hooks";
import {
  addRecentSearch,
  clearRecentSearches,
  getRecentSearches,
} from "@/lib/search-history";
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
  const { showToast } = useCineFlow();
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
  const [recent, setRecent] = useState<string[]>(() => getRecentSearches());

  const tokenRef = useRef(0);
  const hasTmdb = hasValidTmdbKey();

  useEffect(() => {
    if (urlQ && urlQ !== query) {
      Promise.resolve().then(() => setQuery(urlQ));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [urlQ]);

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
      setRecent(addRecentSearch(trimmed));
      setLoading(false);
    }, 350);

    return () => clearTimeout(timer);
  }, [query, hasTmdb]);

  const handleQueryChange = (val: string) => {
    setQuery(val);
    const trimmed = val.trim();
    router.replace(trimmed ? `/search?q=${encodeURIComponent(trimmed)}` : "/search", {
      scroll: false,
    });
  };

  const { listening, toggle: toggleVoice } = useVoiceSearch({
    onTranscript: handleQueryChange,
    onStatus: showToast,
  });

  let visibleList: MediaItem[] = [];
  if (tab === "all" || tab === "movie") visibleList = visibleList.concat(movies);
  if (tab === "all" || tab === "tv") visibleList = visibleList.concat(tv);
  if (tab === "all" || tab === "anime") visibleList = visibleList.concat(anime);

  const totalCount = movies.length + tv.length + anime.length;

  return (
    <div className="screen-container">
      <div className="screen-header">
        <h1 className="screen-title">Find something to watch</h1>
      </div>

      <div className="search-input-wrap">
        <div className="search-input-box">
          <SearchIcon size={18} className="search-input-icon" />
          <input
            type="search"
            className="search-input"
            placeholder="Search movies, TV shows and anime…"
            autoComplete="off"
            autoFocus
            value={query}
            onChange={(e) => handleQueryChange(e.target.value)}
            aria-label="Search movies, TV shows and anime"
          />
          <div className="search-input-actions">
            {query && (
              <button
                type="button"
                className="search-input-clear"
                aria-label="Clear search"
                onClick={() => handleQueryChange("")}
              >
                <CloseIcon size={15} />
              </button>
            )}
            <button
              type="button"
              className={`voice-mic-btn${listening ? " is-listening" : ""}`}
              aria-label="Voice search"
              aria-pressed={listening}
              title="Voice search"
              onClick={toggleVoice}
            >
              <MicIcon size={16} />
            </button>
          </div>
        </div>
      </div>

      <div className="search-tabs">
        {(
          [
            { id: "all", label: query.trim() ? `All (${totalCount})` : "All" },
            { id: "movie", label: query.trim() ? `Movies (${movies.length})` : "Movies" },
            { id: "tv", label: query.trim() ? `TV Shows (${tv.length})` : "TV Shows" },
            { id: "anime", label: query.trim() ? `Anime (${anime.length})` : "Anime" },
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
        recent.length > 0 ? (
          <div className="recent-searches recent-searches-page">
            <div className="recent-searches-header">
              <span>Recent Searches</span>
              <button
                type="button"
                className="recent-clear-btn"
                onClick={() => setRecent(clearRecentSearches())}
              >
                Clear
              </button>
            </div>
            <div className="recent-searches-list">
              {recent.map((term) => (
                <button
                  key={term}
                  type="button"
                  className="recent-chip"
                  onClick={() => handleQueryChange(term)}
                >
                  <ClockIcon size={13} />
                  <span>{term}</span>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <EmptyState
            title="Search CineFlow"
            subtitle="Type a movie, TV show, or anime title above. Tip: press ⌘K or / anywhere to quick search."
          />
        )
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
