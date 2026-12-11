"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeftIcon, ArrowRightIcon } from "@/components/Icons";
import { MovieCard } from "@/components/MovieCard";
import { EmptyState, ErrorState, LoadingState } from "@/components/StateViews";
import { discoverMovies, getMovieGenres } from "@/lib/api/tmdb";
import { hasValidTmdbKey } from "@/lib/config";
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
  page: number;
  genres: GenreItem[];
}

interface MoviesResultSnap {
  items: MediaItem[];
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
  const initialPage = urlProvider && urlProvider !== savedUi?.providerSlug ? 1 : savedUi?.page || 1;

  const initialResKey = `movies:res:${initialProvider}:${initialRegion}:${initialGenre}:${initialYear}:${initialRating}:${initialSort}:${initialPage}`;
  const initialRes = getViewCache<MoviesResultSnap>(initialResKey);

  const [genres, setGenres] = useState<GenreItem[]>(() => savedUi?.genres || []);
  const [providerSlug, setProviderSlug] = useState(initialProvider);
  const [region, setRegion] = useState(initialRegion);
  const [genre, setGenre] = useState(initialGenre);
  const [year, setYear] = useState(initialYear);
  const [rating, setRating] = useState(initialRating);
  const [sort, setSort] = useState(initialSort);
  const [page, setPage] = useState(initialPage);
  const [totalPages, setTotalPages] = useState(initialRes?.totalPages || 1);
  const [items, setItems] = useState<MediaItem[]>(() => initialRes?.items || []);
  const [loading, setLoading] = useState(!initialRes);
  const [error, setError] = useState<string | null>(null);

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
      setPage(1);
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
      page,
      genres,
    });
  }, [providerSlug, region, genre, year, rating, sort, page, genres]);

  const loadResults = useCallback(async () => {
    if (!hasTmdb) {
      setLoading(false);
      return;
    }

    const resKey = `movies:res:${providerSlug}:${region}:${genre}:${year}:${rating}:${sort}:${page}`;
    const cached = getViewCache<MoviesResultSnap>(resKey);
    if (cached) {
      setItems(cached.items);
      setTotalPages(cached.totalPages);
      setLoading(false);
      setError(null);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const platform = OTT_PLATFORMS.find((p) => p.slug === providerSlug);
      const queryRegion = platform ? getPlatformQueryRegion(platform, region) : "";
      const watchProvider = platform
        ? getPlatformProviderId(platform, queryRegion)
        : "";

      const data = await discoverMovies({
        page,
        genre,
        year,
        rating,
        sort,
        watchProvider,
        watchRegion: queryRegion,
      });
      const nextItems = data.results || [];
      const nextTotalPages = Math.min(data.total_pages || 1, 500);
      setViewCache<MoviesResultSnap>(resKey, {
        items: nextItems,
        totalPages: nextTotalPages,
      });
      setItems(nextItems);
      setTotalPages(nextTotalPages);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load movies.");
    } finally {
      setLoading(false);
    }
  }, [hasTmdb, page, genre, year, rating, sort, providerSlug, region]);

  useEffect(() => {
    Promise.resolve().then(() => loadResults());
  }, [loadResults]);

  const handleProviderChange = (nextSlug: string) => {
    setProviderSlug(nextSlug);
    setPage(1);
    const params = new URLSearchParams();
    if (nextSlug) {
      params.set("provider", nextSlug);
      params.set("region", region);
    }
    const qs = params.toString();
    router.replace(qs ? `/movies?${qs}` : "/movies", { scroll: false });
  };

  const handlePageChange = (nextPage: number) => {
    setPage(nextPage);
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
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
            onChange={(e) => {
              setGenre(e.target.value);
              setPage(1);
            }}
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
            onChange={(e) => {
              setYear(e.target.value);
              setPage(1);
            }}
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
            onChange={(e) => {
              setRating(e.target.value);
              setPage(1);
            }}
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
            onChange={(e) => {
              setSort(e.target.value);
              setPage(1);
            }}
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
        <ErrorState message={error} onRetry={loadResults} />
      ) : !items.length ? (
        <EmptyState title="No movies found" subtitle="Try adjusting your filters." />
      ) : (
        <>
          <div className="poster-grid">
            {items.map((item) => (
              <MovieCard key={`movie:${item.contentId}`} item={item} />
            ))}
          </div>

          {totalPages > 1 && (
            <div className="pagination-bar">
              <button
                type="button"
                className="secondary-button"
                disabled={page <= 1}
                onClick={() => handlePageChange(page - 1)}
              >
                <ArrowLeftIcon size={15} />
                <span>Previous</span>
              </button>
              <span>
                Page {page} of {totalPages}
              </span>
              <button
                type="button"
                className="secondary-button"
                disabled={page >= totalPages}
                onClick={() => handlePageChange(page + 1)}
              >
                <span>Next</span>
                <ArrowRightIcon size={15} />
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
