"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getPosterUrl } from "@/lib/api/image";
import { searchAnime } from "@/lib/api/anilist";
import { searchMovies, searchTv } from "@/lib/api/tmdb";
import { hasValidTmdbKey } from "@/lib/config";
import { formatRating, formatYear } from "@/lib/format";
import { useDebouncedValue, useVoiceSearch } from "@/lib/hooks";
import {
  addRecentSearch,
  clearRecentSearches,
  getRecentSearches,
} from "@/lib/search-history";
import type { MediaItem } from "@/lib/types";
import { getViewCache, setViewCache } from "@/lib/view-cache";
import { useCineFlow } from "./CineFlowProvider";
import { ClockIcon, CloseIcon, MicIcon, SearchIcon, StarIcon } from "./Icons";

type SearchTab = "all" | "movie" | "tv" | "anime";

interface GlobalSearchModalProps {
  open: boolean;
  onClose: () => void;
}

interface CachedSearchBundle {
  movies: MediaItem[];
  tv: MediaItem[];
  anime: MediaItem[];
}

function safeCall<T>(promise: Promise<T>, fallback: T): Promise<T> {
  return promise.catch(() => fallback);
}

function getTypeLabel(item: MediaItem): string {
  if (item.mediaType === "anime" || item.source === "anilist") return "Anime";
  if (item.mediaType === "tv") return "TV Show";
  return "Movie";
}

function getDetailsHref(item: MediaItem): string {
  const mediaType =
    item.mediaType ||
    item.media_type ||
    (item.source === "anilist" ? "anime" : "movie");
  const source = item.source || (mediaType === "anime" ? "anilist" : "tmdb");
  const id = item.contentId ?? item.externalId ?? item.id;
  return `/details/${encodeURIComponent(source)}/${encodeURIComponent(
    mediaType
  )}/${encodeURIComponent(String(id))}`;
}

export function GlobalSearchModal({ open, onClose }: GlobalSearchModalProps) {
  const router = useRouter();
  const { showToast } = useCineFlow();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const tokenRef = useRef(0);
  const hasTmdb = hasValidTmdbKey();

  const [query, setQuery] = useState("");
  const { listening, toggle: toggleVoice } = useVoiceSearch({
    onTranscript: setQuery,
    onStatus: showToast,
  });
  const debouncedQuery = useDebouncedValue(query, 300).trim();
  const [tab, setTab] = useState<SearchTab>("all");
  const [movies, setMovies] = useState<MediaItem[]>([]);
  const [tv, setTv] = useState<MediaItem[]>([]);
  const [anime, setAnime] = useState<MediaItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [recent, setRecent] = useState<string[]>([]);
  const [activeIndex, setActiveIndex] = useState(-1);

  useEffect(() => {
    if (!open) return;
    setRecent(getRecentSearches());
    setActiveIndex(-1);
    const id = requestAnimationFrame(() => {
      inputRef.current?.focus();
    });
    return () => cancelAnimationFrame(id);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;

    if (!debouncedQuery) {
      setMovies([]);
      setTv([]);
      setAnime([]);
      setLoading(false);
      setActiveIndex(-1);
      return;
    }

    const resKey = `search:res:${debouncedQuery.toLowerCase()}`;
    const cached = getViewCache<CachedSearchBundle>(resKey);
    if (cached) {
      setMovies(cached.movies);
      setTv(cached.tv);
      setAnime(cached.anime);
      setLoading(false);
      setActiveIndex(0);
      return;
    }

    let cancelled = false;
    const token = ++tokenRef.current;
    setLoading(true);

    Promise.all([
      hasTmdb
        ? safeCall(searchMovies(debouncedQuery, 1), { results: [] })
        : Promise.resolve({ results: [] }),
      hasTmdb
        ? safeCall(searchTv(debouncedQuery, 1), { results: [] })
        : Promise.resolve({ results: [] }),
      safeCall(searchAnime(debouncedQuery, 1, 15), { results: [] }),
    ]).then(([mRes, tvRes, aRes]) => {
      if (cancelled || token !== tokenRef.current) return;
      const nextMovies = mRes.results || [];
      const nextTv = tvRes.results || [];
      const nextAnime = aRes.results || [];
      setViewCache<CachedSearchBundle>(resKey, {
        movies: nextMovies,
        tv: nextTv,
        anime: nextAnime,
      });
      setMovies(nextMovies);
      setTv(nextTv);
      setAnime(nextAnime);
      setLoading(false);
      setActiveIndex(0);
    });

    return () => {
      cancelled = true;
    };
  }, [open, debouncedQuery, hasTmdb]);

  const visibleList = useMemo(() => {
    let list: MediaItem[] = [];
    if (tab === "all" || tab === "movie") list = list.concat(movies);
    if (tab === "all" || tab === "tv") list = list.concat(tv);
    if (tab === "all" || tab === "anime") list = list.concat(anime);
    return list.slice(0, 18);
  }, [tab, movies, tv, anime]);

  const navigateToItem = useCallback(
    (item: MediaItem) => {
      if (debouncedQuery) {
        setRecent(addRecentSearch(debouncedQuery));
      }
      onClose();
      router.push(getDetailsHref(item));
    },
    [debouncedQuery, onClose, router]
  );

  const navigateToFullSearch = useCallback(() => {
    const q = query.trim();
    if (!q) return;
    setRecent(addRecentSearch(q));
    onClose();
    router.push(`/search?q=${encodeURIComponent(q)}`);
  }, [query, onClose, router]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      e.preventDefault();
      onClose();
      return;
    }
    if (e.key === "ArrowDown") {
      if (!visibleList.length) return;
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % visibleList.length);
      return;
    }
    if (e.key === "ArrowUp") {
      if (!visibleList.length) return;
      e.preventDefault();
      setActiveIndex((prev) => (prev <= 0 ? visibleList.length - 1 : prev - 1));
      return;
    }
    if (e.key === "Enter") {
      if (activeIndex >= 0 && visibleList[activeIndex]) {
        e.preventDefault();
        navigateToItem(visibleList[activeIndex]);
      } else if (query.trim()) {
        e.preventDefault();
        navigateToFullSearch();
      }
    }
  };

  if (!open) return null;

  const totalCount = movies.length + tv.length + anime.length;

  return (
    <div
      className="global-search-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Global search"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      onKeyDown={handleKeyDown}
    >
      <div className="global-search-dialog">
        <div className="global-search-input-row">
          <SearchIcon size={18} className="global-search-icon" />
          <input
            ref={inputRef}
            type="search"
            className="global-search-input"
            placeholder="Search movies, TV shows, anime…"
            autoComplete="off"
            spellCheck={false}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search movies, TV shows, and anime"
          />
          {query && (
            <button
              type="button"
              className="global-search-clear"
              aria-label="Clear search"
              onClick={() => {
                setQuery("");
                inputRef.current?.focus();
              }}
            >
              <CloseIcon size={14} />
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
            <MicIcon size={15} />
          </button>
          <button
            type="button"
            className="global-search-esc"
            onClick={onClose}
            aria-label="Close search"
          >
            ESC
          </button>
        </div>

        {debouncedQuery && (
          <div className="global-search-tabs" role="tablist" aria-label="Filter results by type">
            {(
              [
                { id: "all", label: `All (${totalCount})` },
                { id: "movie", label: `Movies (${movies.length})` },
                { id: "tv", label: `TV (${tv.length})` },
                { id: "anime", label: `Anime (${anime.length})` },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={tab === t.id}
                className={`global-search-tab${tab === t.id ? " is-active" : ""}`}
                onClick={() => {
                  setTab(t.id);
                  setActiveIndex(0);
                }}
              >
                {t.label}
              </button>
            ))}
          </div>
        )}

        <div className="global-search-body">
          {!debouncedQuery ? (
            <div className="global-search-empty">
              {recent.length > 0 ? (
                <div className="recent-searches">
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
                        onClick={() => setQuery(term)}
                      >
                        <ClockIcon size={13} />
                        <span>{term}</span>
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <p className="global-search-hint">
                  Type to search across Movies, TV Shows, and Anime. Use{" "}
                  <kbd>↑</kbd> <kbd>↓</kbd> to navigate and <kbd>Enter</kbd> to open.
                </p>
              )}
            </div>
          ) : loading ? (
            <div className="global-search-skeleton-list" role="status" aria-label={`Searching "${debouncedQuery}"`}>
              <span className="sr-only">Searching “{debouncedQuery}”…</span>
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="global-search-skeleton-row">
                  <div className="skeleton-box global-search-skeleton-thumb" />
                  <div className="global-search-skeleton-meta">
                    <div className="skeleton-box skeleton-line skeleton-line-md" />
                    <div className="skeleton-box skeleton-line skeleton-line-xs" />
                  </div>
                </div>
              ))}
            </div>
          ) : !visibleList.length ? (
            <div className="global-search-empty">
              <p className="global-search-hint">
                No matches found for “{debouncedQuery}”.
              </p>
            </div>
          ) : (
            <ul className="global-search-results" role="listbox">
              {visibleList.map((item, idx) => {
                const poster = getPosterUrl(item);
                const year = formatYear(item);
                const rating = formatRating(item);
                const isSelected = idx === activeIndex;
                return (
                  <li key={`${item.source}:${item.mediaType}:${item.contentId ?? item.id}`}>
                    <button
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      className={`global-search-item${isSelected ? " is-selected" : ""}`}
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => navigateToItem(item)}
                    >
                      <div className="global-search-thumb">
                        {poster ? (
                          <img src={poster} alt="" loading="lazy" />
                        ) : (
                          <span>{item.title?.slice(0, 1) || "?"}</span>
                        )}
                      </div>
                      <div className="global-search-meta">
                        <span className="global-search-title">
                          {item.title || item.name}
                        </span>
                        <span className="global-search-sub">
                          <span className="global-search-badge">
                            {getTypeLabel(item)}
                          </span>
                          {year && <span>{year}</span>}
                          {rating && (
                            <span className="global-search-rating">
                              <StarIcon size={11} />
                              {rating}
                            </span>
                          )}
                        </span>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <footer className="global-search-footer">
          <div className="global-search-shortcuts">
            <span><kbd>↑</kbd><kbd>↓</kbd> Navigate</span>
            <span><kbd>Enter</kbd> Open</span>
            <span><kbd>ESC</kbd> Close</span>
          </div>
          {query.trim() && (
            <Link
              href={`/search?q=${encodeURIComponent(query.trim())}`}
              className="global-search-all-link"
              onClick={() => {
                setRecent(addRecentSearch(query.trim()));
                onClose();
              }}
            >
              View all results →
            </Link>
          )}
        </footer>
      </div>
    </div>
  );
}
