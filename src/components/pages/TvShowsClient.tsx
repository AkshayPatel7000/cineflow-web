"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { FilterSearchInput } from "@/components/FilterSearchInput";
import { InfiniteScrollSentinel } from "@/components/InfiniteScrollSentinel";
import { MovieCard } from "@/components/MovieCard";
import { EmptyState, ErrorState, LoadingState } from "@/components/StateViews";
import {
  discoverTv,
  getOnTheAirTv,
  getPopularTv,
  getTopRatedTv,
  getTvGenres,
  searchTv,
} from "@/lib/api/tmdb";
import { hasValidTmdbKey } from "@/lib/config";
import { appendUniqueMedia } from "@/lib/format";
import { useCurrentYear, useDebouncedValue } from "@/lib/hooks";
import {
  detectDefaultRegion,
  getPlatformProviderId,
  getPlatformQueryRegion,
  OTT_FILTER_REGIONS,
  OTT_PLATFORMS,
} from "@/lib/ott";
import type { GenreItem, MediaItem } from "@/lib/types";
import { getViewCache, setViewCache } from "@/lib/view-cache";

interface TvFiltersSnap {
  providerSlug: string;
  region: string;
  category: "popular" | "top_rated" | "on_the_air";
  genre: string;
  year: string;
  rating: string;
  search: string;
  genres: GenreItem[];
}

interface TvResultSnap {
  items: MediaItem[];
  page: number;
  totalPages: number;
}

export function TvShowsClient() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const urlProvider = searchParams.get("provider") || "";
  const urlRegion = searchParams.get("region") || "";
  const savedUi = getViewCache<TvFiltersSnap>("tv:ui");

  const initialProvider = urlProvider || savedUi?.providerSlug || "";
  const initialRegion = urlRegion || savedUi?.region || "IN";
  const initialCategory = savedUi?.category || "popular";
  const initialGenre = savedUi?.genre || "";
  const initialYear = savedUi?.year || "";
  const initialRating = savedUi?.rating || "";
  const initialSearch = savedUi?.search || "";
  const effectiveInitRegion = initialProvider ? initialRegion : "global";

  const initialResKey = `tv:res:${initialProvider}:${effectiveInitRegion}:${initialCategory}:${initialGenre}:${initialYear}:${initialRating}:${initialSearch.trim().toLowerCase()}`;
  const initialRes = getViewCache<TvResultSnap>(initialResKey);

  const [genres, setGenres] = useState<GenreItem[]>(() => savedUi?.genres || []);
  const [providerSlug, setProviderSlug] = useState(initialProvider);
  const [region, setRegion] = useState(initialRegion);
  const [category, setCategory] = useState<"popular" | "top_rated" | "on_the_air">(
    initialCategory
  );
  const [genre, setGenre] = useState(initialGenre);
  const [year, setYear] = useState(initialYear);
  const [rating, setRating] = useState(initialRating);
  const [search, setSearch] = useState(initialSearch);
  const debouncedSearch = useDebouncedValue(search, 350).trim();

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
    getTvGenres()
      .then((list) => setGenres(list))
      .catch(() => setGenres([]));
  }, [hasTmdb, genres.length]);

  useEffect(() => {
    setViewCache<TvFiltersSnap>("tv:ui", {
      providerSlug,
      region,
      category,
      genre,
      year,
      rating,
      search,
      genres,
    });
  }, [providerSlug, region, category, genre, year, rating, search, genres]);

  const fetchTvPage = useCallback(
    async (targetPage: number) => {
      if (debouncedSearch) {
        return searchTv(debouncedSearch, targetPage);
      }

      const platform = OTT_PLATFORMS.find((p) => p.slug === providerSlug);
      const queryRegion = platform ? getPlatformQueryRegion(platform, region) : "";
      const watchProvider = platform
        ? getPlatformProviderId(platform, queryRegion)
        : "";

      const hasCustomFilters = Boolean(genre || year || rating || watchProvider);
      if (hasCustomFilters) {
        return discoverTv({
          page: targetPage,
          genre,
          year,
          rating,
          sort: category === "top_rated" ? "vote_average.desc" : "popularity.desc",
          watchProvider,
          watchRegion: queryRegion,
        });
      }
      if (category === "top_rated") return getTopRatedTv(targetPage);
      if (category === "on_the_air") return getOnTheAirTv(targetPage);
      return getPopularTv(targetPage);
    },
    [debouncedSearch, providerSlug, region, category, genre, year, rating]
  );

  const loadInitial = useCallback(async () => {
    if (!hasTmdb) {
      setLoading(false);
      return;
    }

    const effectiveRegion = providerSlug ? region : "global";
    const resKey = `tv:res:${providerSlug}:${effectiveRegion}:${category}:${genre}:${year}:${rating}:${debouncedSearch.toLowerCase()}`;
    const cached = getViewCache<TvResultSnap>(resKey);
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
      const data = await fetchTvPage(1);
      if (token !== tokenRef.current) return;
      const nextItems = data.results || [];
      const nextTotalPages = Math.min(data.total_pages || 1, 500);
      setViewCache<TvResultSnap>(resKey, {
        items: nextItems,
        page: 1,
        totalPages: nextTotalPages,
      });
      setItems(nextItems);
      setPage(1);
      setTotalPages(nextTotalPages);
    } catch (err) {
      if (token !== tokenRef.current) return;
      setError(err instanceof Error ? err.message : "Failed to load TV shows.");
    } finally {
      if (token === tokenRef.current) setLoading(false);
    }
  }, [hasTmdb, providerSlug, region, category, genre, year, rating, debouncedSearch, fetchTvPage]);

  useEffect(() => {
    Promise.resolve().then(() => loadInitial());
  }, [loadInitial]);

  const loadMore = useCallback(async () => {
    if (!hasTmdb || loading || loadingMore || page >= totalPages) return;
    const nextPage = page + 1;
    const token = tokenRef.current;
    const effectiveRegion = providerSlug ? region : "global";
    const resKey = `tv:res:${providerSlug}:${effectiveRegion}:${category}:${genre}:${year}:${rating}:${debouncedSearch.toLowerCase()}`;

    setLoadingMore(true);
    setLoadMoreError(null);

    try {
      const data = await fetchTvPage(nextPage);
      if (token !== tokenRef.current) return;
      const nextTotalPages = Math.min(data.total_pages || totalPages, 500);
      setItems((prev) => {
        const merged = appendUniqueMedia(prev, data.results || []);
        setViewCache<TvResultSnap>(resKey, {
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
    category,
    genre,
    year,
    rating,
    debouncedSearch,
    fetchTvPage,
  ]);

  const handleProviderChange = (nextSlug: string) => {
    setProviderSlug(nextSlug);
    const params = new URLSearchParams();
    if (nextSlug) {
      params.set("provider", nextSlug);
      params.set("region", region);
    }
    const qs = params.toString();
    router.replace(qs ? `/tv?${qs}` : "/tv", { scroll: false });
  };

  const activePlatform = OTT_PLATFORMS.find((p) => p.slug === providerSlug);
  const hasActiveFilters = Boolean(
    search || providerSlug || genre || year || rating || category !== "popular"
  );

  const handleResetFilters = () => {
    setSearch("");
    setCategory("popular");
    setGenre("");
    setYear("");
    setRating("");
    if (providerSlug) handleProviderChange("");
  };

  return (
    <div className="screen-container">
      <div className="screen-header">
        <h1 className="screen-title">
          {activePlatform ? `${activePlatform.name} TV Shows` : "TV Shows"}
        </h1>
      </div>

      <div className="filter-bar">
        <FilterSearchInput
          id="tv-search"
          value={search}
          placeholder="Search TV shows…"
          onChange={setSearch}
        />

        <div className="filter-group">
          <label htmlFor="tv-platform">Platform</label>
          <select
            id="tv-platform"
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
          <label htmlFor="tv-category">Browse</label>
          <select
            id="tv-category"
            className="filter-select"
            value={category}
            onChange={(e) =>
              setCategory(e.target.value as "popular" | "top_rated" | "on_the_air")
            }
          >
            <option value="popular">Popular</option>
            <option value="top_rated">Top Rated</option>
            <option value="on_the_air">On The Air</option>
          </select>
        </div>

        <div className="filter-group">
          <label htmlFor="tv-genre">Genre</label>
          <select
            id="tv-genre"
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
          <label htmlFor="tv-year">Year</label>
          <select
            id="tv-year"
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
          <label htmlFor="tv-rating">Rating</label>
          <select
            id="tv-rating"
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

      {!hasTmdb ? (
        <EmptyState
          title="TMDB API Key Required"
          subtitle="Set NEXT_PUBLIC_TMDB_API_KEY in .env.local to browse TV shows."
        />
      ) : loading ? (
        <LoadingState message="Loading TV shows…" />
      ) : error ? (
        <ErrorState message={error} onRetry={loadInitial} />
      ) : !items.length ? (
        <EmptyState title="No TV shows found" subtitle="Try adjusting your filters." />
      ) : (
        <>
          <div className="poster-grid">
            {items.map((item) => (
              <MovieCard key={`tv:${item.contentId}`} item={item} />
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
