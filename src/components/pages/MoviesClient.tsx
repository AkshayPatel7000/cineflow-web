"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { InfiniteScrollSentinel } from "@/components/InfiniteScrollSentinel";
import { MovieCard } from "@/components/MovieCard";
import { EmptyState, ErrorState, LoadingState } from "@/components/StateViews";
import { discoverMovies, getMovieGenres } from "@/lib/api/tmdb";
import { hasValidTmdbKey } from "@/lib/config";
import { appendUniqueMedia } from "@/lib/format";
import { useCurrentYear } from "@/lib/hooks";
import {
  detectDefaultRegion,
  getPlatformProviderId,
  getPlatformQueryRegion,
  OTT_FILTER_REGIONS,
  OTT_PLATFORMS,
} from "@/lib/ott";
import type { GenreItem, MediaItem } from "@/lib/types";
import { getViewCache, setViewCache } from "@/lib/view-cache";

interface MoviesFiltersSnap {
  providerSlug: string;
  region: string;
  genre: string;
  year: string;
  rating: string;
  sort: string;
  genres: GenreItem[];
}

interface MoviesResultSnap {
  items: MediaItem[];
  page: number;
  totalPages: number;
}

export function MoviesClient() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const urlProvider = searchParams.get("provider") || "";
  const urlRegion = searchParams.get("region") || "";
  const savedUi = getViewCache<MoviesFiltersSnap>("movies:ui");

  const initialProvider = urlProvider || savedUi?.providerSlug || "";
  const initialRegion = urlRegion || savedUi?.region || "IN";
  const initialGenre = savedUi?.genre || "";
  const initialYear = savedUi?.year || "";
  const initialRating = savedUi?.rating || "";
  const initialSort = savedUi?.sort || "popularity.desc";
  const effectiveInitRegion = initialProvider ? initialRegion : "global";

  const initialResKey = `movies:res:${initialProvider}:${effectiveInitRegion}:${initialGenre}:${initialYear}:${initialRating}:${initialSort}`;
  const initialRes = getViewCache<MoviesResultSnap>(initialResKey);

  const [genres, setGenres] = useState<GenreItem[]>(() => savedUi?.genres || []);
  const [providerSlug, setProviderSlug] = useState(initialProvider);
  const [region, setRegion] = useState(initialRegion);
  const [genre, setGenre] = useState(initialGenre);
  const [year, setYear] = useState(initialYear);
  const [rating, setRating] = useState(initialRating);
  const [sort, setSort] = useState(initialSort);

  const [page, setPage] = useState(initialRes?.page || 1);
  const [totalPages, setTotalPages] = useState(initialRes?.totalPages || 1);
  const [items, setItems] = useState<MediaItem[]>(() => initialRes?.items || []);
  const [loading, setLoading] = useState(!initialRes);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loadMoreError, setLoadMoreError] = useState<string | null>(null);

  const tokenRef = useRef(0);
  const hasTmdb = hasValidTmdbKey();
  const currentYear = useCurrentYear();
  const years = Array.from({ length: currentYear - 1979 }, (_, i) => currentYear - i);

  useEffect(() => {
    if (!urlProvider && !urlRegion) {
      if (!savedUi?.region) {
        const detected = detectDefaultRegion(OTT_FILTER_REGIONS.map((item) => item.code));
        Promise.resolve().then(() => setRegion(detected));
      }
      return;
    }
    Promise.resolve().then(() => {
      if (urlProvider) setProviderSlug(urlProvider);
      if (urlRegion) setRegion(urlRegion);
    });
  }, [urlProvider, urlRegion, savedUi?.region]);

  useEffect(() => {
    if (!hasTmdb || genres.length > 0) return;
    getMovieGenres()
      .then((list) => setGenres(list))
      .catch(() => setGenres([]));
  }, [hasTmdb, genres.length]);

  useEffect(() => {
    setViewCache<MoviesFiltersSnap>("movies:ui", {
      providerSlug,
      region,
      genre,
      year,
      rating,
      sort,
      genres,
    });
  }, [providerSlug, region, genre, year, rating, sort, genres]);

  const fetchMoviesPage = useCallback(
    async (targetPage: number) => {
      const platform = OTT_PLATFORMS.find((p) => p.slug === providerSlug);
      const queryRegion = platform ? getPlatformQueryRegion(platform, region) : "";
      const watchProvider = platform
        ? getPlatformProviderId(platform, queryRegion)
        : "";

      return discoverMovies({
        page: targetPage,
        genre,
        year,
        rating,
        sort,
        watchProvider,
        watchRegion: queryRegion,
      });
    },
    [providerSlug, region, genre, year, rating, sort]
  );

  const loadInitial = useCallback(async () => {
    if (!hasTmdb) {
      setLoading(false);
      return;
    }

    const effectiveRegion = providerSlug ? region : "global";
    const resKey = `movies:res:${providerSlug}:${effectiveRegion}:${genre}:${year}:${rating}:${sort}`;
    const cached = getViewCache<MoviesResultSnap>(resKey);
    if (cached) {
      setItems(cached.items);
      setPage(cached.page);
      setTotalPages(cached.totalPages);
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
      const data = await fetchMoviesPage(1);
      if (token !== tokenRef.current) return;
      const nextItems = data.results || [];
      const nextTotalPages = Math.min(data.total_pages || 1, 500);
      setViewCache<MoviesResultSnap>(resKey, {
        items: nextItems,
        page: 1,
        totalPages: nextTotalPages,
      });
      setItems(nextItems);
      setPage(1);
      setTotalPages(nextTotalPages);
    } catch (err) {
      if (token !== tokenRef.current) return;
      setError(err instanceof Error ? err.message : "Failed to load movies.");
    } finally {
      if (token === tokenRef.current) setLoading(false);
    }
  }, [hasTmdb, providerSlug, region, genre, year, rating, sort, fetchMoviesPage]);

  useEffect(() => {
    Promise.resolve().then(() => loadInitial());
  }, [loadInitial]);

  const loadMore = useCallback(async () => {
    if (!hasTmdb || loading || loadingMore || page >= totalPages) return;
    const nextPage = page + 1;
    const token = tokenRef.current;
    const effectiveRegion = providerSlug ? region : "global";
    const resKey = `movies:res:${providerSlug}:${effectiveRegion}:${genre}:${year}:${rating}:${sort}`;

    setLoadingMore(true);
    setLoadMoreError(null);

    try {
      const data = await fetchMoviesPage(nextPage);
      if (token !== tokenRef.current) return;
      const nextTotalPages = Math.min(data.total_pages || totalPages, 500);
      setItems((prev) => {
        const merged = appendUniqueMedia(prev, data.results || []);
        setViewCache<MoviesResultSnap>(resKey, {
          items: merged,
          page: nextPage,
          totalPages: nextTotalPages,
        });
        return merged;
      });
      setPage(nextPage);
      setTotalPages(nextTotalPages);
    } catch (err) {
      if (token !== tokenRef.current) return;
      setLoadMoreError(err instanceof Error ? err.message : "Failed to load more.");
    } finally {
      if (token === tokenRef.current) setLoadingMore(false);
    }
  }, [
    hasTmdb,
    loading,
    loadingMore,
    page,
    totalPages,
    providerSlug,
    region,
    genre,
    year,
    rating,
    sort,
    fetchMoviesPage,
  ]);

  const handleProviderChange = (nextSlug: string) => {
    setProviderSlug(nextSlug);
    const params = new URLSearchParams();
    if (nextSlug) {
      params.set("provider", nextSlug);
      params.set("region", region);
    }
    const qs = params.toString();
    router.replace(qs ? `/movies?${qs}` : "/movies", { scroll: false });
  };

  const activePlatform = OTT_PLATFORMS.find((p) => p.slug === providerSlug);

  return (
    <div className="screen-container">
      <div className="screen-header">
        <h1 className="screen-title">
          {activePlatform ? `${activePlatform.name} Movies` : "Movies"}
        </h1>
      </div>

      <div className="filter-bar">
        <div className="filter-group">
          <label htmlFor="movie-platform">Platform</label>
          <select
            id="movie-platform"
            className="filter-select"
            value={providerSlug}
            onChange={(e) => handleProviderChange(e.target.value)}
          >
            <option value="">All Platforms</option>
            {OTT_PLATFORMS.map((p) => (
              <option key={p.slug} value={p.slug}>
                {p.name}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label htmlFor="movie-genre">Genre</label>
          <select
            id="movie-genre"
            className="filter-select"
            value={genre}
            onChange={(e) => setGenre(e.target.value)}
          >
            <option value="">All Genres</option>
            {genres.map((g) => (
              <option key={g.id} value={String(g.id)}>
                {g.name}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label htmlFor="movie-year">Year</label>
          <select
            id="movie-year"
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
          <label htmlFor="movie-rating">Rating</label>
          <select
            id="movie-rating"
            className="filter-select"
            value={rating}
            onChange={(e) => setRating(e.target.value)}
          >
            <option value="">Any Rating</option>
            <option value="6">6.0+ ★</option>
            <option value="7">7.0+ ★</option>
            <option value="8">8.0+ ★</option>
          </select>
        </div>

        <div className="filter-group">
          <label htmlFor="movie-sort">Sort</label>
          <select
            id="movie-sort"
            className="filter-select"
            value={sort}
            onChange={(e) => setSort(e.target.value)}
          >
            <option value="popularity.desc">Popularity</option>
            <option value="vote_average.desc">Top Rated</option>
            <option value="primary_release_date.desc">Newest</option>
          </select>
        </div>
      </div>

      {!hasTmdb ? (
        <EmptyState
          title="TMDB API Key Required"
          subtitle="Set NEXT_PUBLIC_TMDB_API_KEY in .env.local to browse movies."
        />
      ) : loading ? (
        <LoadingState message="Loading movies…" />
      ) : error ? (
        <ErrorState message={error} onRetry={loadInitial} />
      ) : !items.length ? (
        <EmptyState title="No movies found" subtitle="Try adjusting your filters." />
      ) : (
        <>
          <div className="poster-grid">
            {items.map((item) => (
              <MovieCard key={`movie:${item.contentId}`} item={item} />
            ))}
          </div>

          <InfiniteScrollSentinel
            hasMore={page < totalPages}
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
