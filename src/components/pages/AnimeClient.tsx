"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { FilterSearchInput } from "@/components/FilterSearchInput";
import { InfiniteScrollSentinel } from "@/components/InfiniteScrollSentinel";
import { MovieCard } from "@/components/MovieCard";
import { EmptyState, ErrorState, LoadingState } from "@/components/StateViews";
import { discoverAnime, getAnimeGenres } from "@/lib/api/anilist";
import { appendUniqueMedia } from "@/lib/format";
import { useCurrentYear, useDebouncedValue } from "@/lib/hooks";
import type { MediaItem } from "@/lib/types";
import { getViewCache, setViewCache } from "@/lib/view-cache";

interface AnimeUiSnap {
  genre: string;
  year: string;
  sort: string;
  search: string;
  genres: string[];
}

interface AnimeResSnap {
  items: MediaItem[];
  page: number;
  hasNextPage: boolean;
}

export function AnimeClient() {
  const savedUi = getViewCache<AnimeUiSnap>("anime:ui");
  const initialGenre = savedUi?.genre || "";
  const initialYear = savedUi?.year || "";
  const initialSort = savedUi?.sort || "TRENDING_DESC";
  const initialSearch = savedUi?.search || "";
  const initialResKey = `anime:res:${initialGenre}:${initialYear}:${initialSort}:${initialSearch.trim().toLowerCase()}`;
  const initialRes = getViewCache<AnimeResSnap>(initialResKey);

  const [genres, setGenres] = useState<string[]>(() => savedUi?.genres || []);
  const [genre, setGenre] = useState(initialGenre);
  const [year, setYear] = useState(initialYear);
  const [sort, setSort] = useState(initialSort);
  const [search, setSearch] = useState(initialSearch);
  const debouncedSearch = useDebouncedValue(search, 350).trim();

  const [page, setPage] = useState(initialRes?.page || 1);
  const [hasNextPage, setHasNextPage] = useState(initialRes?.hasNextPage || false);
  const [items, setItems] = useState<MediaItem[]>(() => initialRes?.items || []);
  const [loading, setLoading] = useState(!initialRes);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loadMoreError, setLoadMoreError] = useState<string | null>(null);

  const tokenRef = useRef(0);
  const currentYear = useCurrentYear();
  const years = Array.from({ length: currentYear - 1989 }, (_, i) => currentYear - i);

  useEffect(() => {
    if (genres.length > 0) return;
    getAnimeGenres()
      .then((list) => setGenres(list.filter((g) => g !== "Hentai")))
      .catch(() => setGenres([]));
  }, [genres.length]);

  useEffect(() => {
    setViewCache<AnimeUiSnap>("anime:ui", { genre, year, sort, search, genres });
  }, [genre, year, sort, search, genres]);

  const loadInitial = useCallback(async () => {
    const resKey = `anime:res:${genre}:${year}:${sort}:${debouncedSearch.toLowerCase()}`;
    const cached = getViewCache<AnimeResSnap>(resKey);
    if (cached) {
      setItems(cached.items);
      setPage(cached.page);
      setHasNextPage(cached.hasNextPage);
      setLoading(false);
      setLoadingMore(false);
      setError(null);
      setLoadMoreError(null);
      return;
    }

    const token = ++tokenRef.current;
    setLoading(true);
    setLoadingMore(false);
    setError(null);
    setLoadMoreError(null);

    try {
      const effectiveSort =
        debouncedSearch && sort === "TRENDING_DESC" ? "SEARCH_MATCH" : sort;
      const data = await discoverAnime({
        page: 1,
        perPage: 24,
        genre: genre || undefined,
        year: year ? Number(year) : undefined,
        sort: effectiveSort,
        search: debouncedSearch || undefined,
      });
      if (token !== tokenRef.current) return;
      const nextItems = data.results || [];
      const nextHasNext = Boolean(data.pageInfo?.hasNextPage);
      setViewCache<AnimeResSnap>(resKey, {
        items: nextItems,
        page: 1,
        hasNextPage: nextHasNext,
      });
      setItems(nextItems);
      setPage(1);
      setHasNextPage(nextHasNext);
    } catch (err) {
      if (token !== tokenRef.current) return;
      setError(err instanceof Error ? err.message : "Failed to load anime.");
    } finally {
      if (token === tokenRef.current) setLoading(false);
    }
  }, [genre, year, sort, debouncedSearch]);

  useEffect(() => {
    Promise.resolve().then(() => loadInitial());
  }, [loadInitial]);

  const loadMore = useCallback(async () => {
    if (loading || loadingMore || !hasNextPage) return;
    const nextPage = page + 1;
    const token = tokenRef.current;
    const resKey = `anime:res:${genre}:${year}:${sort}:${debouncedSearch.toLowerCase()}`;

    setLoadingMore(true);
    setLoadMoreError(null);

    try {
      const effectiveSort =
        debouncedSearch && sort === "TRENDING_DESC" ? "SEARCH_MATCH" : sort;
      const data = await discoverAnime({
        page: nextPage,
        perPage: 24,
        genre: genre || undefined,
        year: year ? Number(year) : undefined,
        sort: effectiveSort,
        search: debouncedSearch || undefined,
      });
      if (token !== tokenRef.current) return;
      const nextHasNext = Boolean(data.pageInfo?.hasNextPage);
      setItems((prev) => {
        const merged = appendUniqueMedia(prev, data.results || []);
        setViewCache<AnimeResSnap>(resKey, {
          items: merged,
          page: nextPage,
          hasNextPage: nextHasNext,
        });
        return merged;
      });
      setPage(nextPage);
      setHasNextPage(nextHasNext);
    } catch (err) {
      if (token !== tokenRef.current) return;
      setLoadMoreError(err instanceof Error ? err.message : "Failed to load more.");
    } finally {
      if (token === tokenRef.current) setLoadingMore(false);
    }
  }, [loading, loadingMore, hasNextPage, page, genre, year, sort, debouncedSearch]);

  const hasActiveFilters = Boolean(
    search || genre || year || sort !== "TRENDING_DESC"
  );

  const handleResetFilters = () => {
    setSearch("");
    setGenre("");
    setYear("");
    setSort("TRENDING_DESC");
  };

  return (
    <div className="screen-container">
      <div className="screen-header">
        <h1 className="screen-title">Anime</h1>
      </div>

      <div className="filter-bar">
        <FilterSearchInput
          id="anime-search"
          value={search}
          placeholder="Search anime…"
          onChange={setSearch}
        />

        <div className="filter-group">
          <label htmlFor="anime-genre">Genre</label>
          <select
            id="anime-genre"
            className="filter-select"
            value={genre}
            onChange={(e) => setGenre(e.target.value)}
          >
            <option value="">All Genres</option>
            {genres.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label htmlFor="anime-year">Year</label>
          <select
            id="anime-year"
            className="filter-select"
            value={year}
            onChange={(e) => setYear(e.target.value)}
          >
            <option value="">All Years</option>
            {years.map((y) => (
              <option key={y} value={String(y)}>
                {y}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label htmlFor="anime-sort">Sort</label>
          <select
            id="anime-sort"
            className="filter-select"
            value={sort}
            onChange={(e) => setSort(e.target.value)}
          >
            <option value="TRENDING_DESC">Trending</option>
            <option value="POPULARITY_DESC">Most Popular</option>
            <option value="SCORE_DESC">Top Rated</option>
          </select>
        </div>

        {hasActiveFilters && (
          <button
            type="button"
            className="filter-reset-btn"
            onClick={handleResetFilters}
          >
            Clear
          </button>
        )}
      </div>

      {loading ? (
        <LoadingState message="Loading anime…" />
      ) : error ? (
        <ErrorState message={error} onRetry={loadInitial} />
      ) : !items.length ? (
        <EmptyState title="No anime found" subtitle="Try adjusting your filters." />
      ) : (
        <>
          <div className="poster-grid">
            {items.map((item) => (
              <MovieCard key={`anime:${item.contentId}`} item={item} />
            ))}
          </div>

          <InfiniteScrollSentinel
            hasMore={hasNextPage}
            loadingMore={loadingMore}
            error={loadMoreError}
            itemCount={items.length}
            onLoadMore={loadMore}
          />
        </>
      )}
    </div>
  );
}
