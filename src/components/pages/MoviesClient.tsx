"use client";

import React, { useCallback, useEffect, useState } from "react";
import { ArrowLeftIcon, ArrowRightIcon } from "@/components/Icons";
import { MovieCard } from "@/components/MovieCard";
import { EmptyState, ErrorState, LoadingState } from "@/components/StateViews";
import { discoverMovies, getMovieGenres } from "@/lib/api/tmdb";
import { hasValidTmdbKey } from "@/lib/config";
import { useCurrentYear } from "@/lib/hooks";
import type { GenreItem, MediaItem } from "@/lib/types";

export function MoviesClient() {
  const [genres, setGenres] = useState<GenreItem[]>([]);
  const [genre, setGenre] = useState("");
  const [year, setYear] = useState("");
  const [rating, setRating] = useState("");
  const [sort, setSort] = useState("popularity.desc");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [items, setItems] = useState<MediaItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const hasTmdb = hasValidTmdbKey();
  const currentYear = useCurrentYear();
  const years = Array.from({ length: currentYear - 1979 }, (_, i) => currentYear - i);

  useEffect(() => {
    if (!hasTmdb) return;
    getMovieGenres()
      .then((list) => setGenres(list))
      .catch(() => setGenres([]));
  }, [hasTmdb]);

  const loadResults = useCallback(async () => {
    if (!hasTmdb) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const data = await discoverMovies({ page, genre, year, rating, sort });
      setItems(data.results || []);
      setTotalPages(Math.min(data.total_pages || 1, 500));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load movies.");
    } finally {
      setLoading(false);
    }
  }, [hasTmdb, page, genre, year, rating, sort]);

  useEffect(() => {
    Promise.resolve().then(() => loadResults());
  }, [loadResults]);

  const handlePageChange = (nextPage: number) => {
    setPage(nextPage);
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  return (
    <div className="screen-container">
      <div className="screen-header">
        <h1 className="screen-title">Movies</h1>
      </div>

      <div className="filter-bar">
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
