"use client";

import React, { useCallback, useEffect, useState } from "react";
import { ArrowLeftIcon, ArrowRightIcon } from "@/components/Icons";
import { MovieCard } from "@/components/MovieCard";
import { EmptyState, ErrorState, LoadingState } from "@/components/StateViews";
import { discoverAnime, getAnimeGenres } from "@/lib/api/anilist";
import { useCurrentYear } from "@/lib/hooks";
import type { MediaItem } from "@/lib/types";

export function AnimeClient() {
  const [genres, setGenres] = useState<string[]>([]);
  const [genre, setGenre] = useState("");
  const [year, setYear] = useState("");
  const [sort, setSort] = useState("TRENDING_DESC");
  const [page, setPage] = useState(1);
  const [hasNextPage, setHasNextPage] = useState(false);
  const [items, setItems] = useState<MediaItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const currentYear = useCurrentYear();
  const years = Array.from({ length: currentYear - 1989 }, (_, i) => currentYear - i);

  useEffect(() => {
    getAnimeGenres()
      .then((list) => setGenres(list.filter((g) => g !== "Hentai")))
      .catch(() => setGenres([]));
  }, []);

  const loadResults = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await discoverAnime({
        page,
        perPage: 24,
        genre: genre || undefined,
        year: year ? Number(year) : undefined,
        sort,
      });
      setItems(data.results || []);
      setHasNextPage(Boolean(data.pageInfo?.hasNextPage));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load anime.");
    } finally {
      setLoading(false);
    }
  }, [page, genre, year, sort]);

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
        <h1 className="screen-title">Anime</h1>
      </div>

      <div className="filter-bar">
        <div className="filter-group">
          <label htmlFor="anime-genre">Genre</label>
          <select
            id="anime-genre"
            className="filter-select"
            value={genre}
            onChange={(e) => {
              setGenre(e.target.value);
              setPage(1);
            }}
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
          <label htmlFor="anime-sort">Sort</label>
          <select
            id="anime-sort"
            className="filter-select"
            value={sort}
            onChange={(e) => {
              setSort(e.target.value);
              setPage(1);
            }}
          >
            <option value="TRENDING_DESC">Trending</option>
            <option value="POPULARITY_DESC">Most Popular</option>
            <option value="SCORE_DESC">Top Rated</option>
          </select>
        </div>
      </div>

      {loading ? (
        <LoadingState message="Loading anime…" />
      ) : error ? (
        <ErrorState message={error} onRetry={loadResults} />
      ) : !items.length ? (
        <EmptyState title="No anime found" subtitle="Try adjusting your filters." />
      ) : (
        <>
          <div className="poster-grid">
            {items.map((item) => (
              <MovieCard key={`anime:${item.contentId}`} item={item} />
            ))}
          </div>

          {(page > 1 || hasNextPage) && (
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
              <span>Page {page}</span>
              <button
                type="button"
                className="secondary-button"
                disabled={!hasNextPage}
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
