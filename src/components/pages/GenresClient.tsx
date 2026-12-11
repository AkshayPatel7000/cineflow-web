"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeftIcon, ArrowRightIcon } from "@/components/Icons";
import { MovieCard } from "@/components/MovieCard";
import { EmptyState, ErrorState, LoadingState } from "@/components/StateViews";
import { discoverAnime, getAnimeGenres } from "@/lib/api/anilist";
import {
  discoverMovies,
  discoverTv,
  getMovieGenres,
  getTvGenres,
} from "@/lib/api/tmdb";
import { hasValidTmdbKey } from "@/lib/config";
import type { GenreItem, MediaItem, MediaType } from "@/lib/types";
import { getViewCache, setViewCache } from "@/lib/view-cache";

interface GenresListSnap {
  movieGenres: GenreItem[];
  tvGenres: GenreItem[];
  animeGenres: GenreItem[];
}

interface GenresResultSnap {
  items: MediaItem[];
  totalPages: number;
  hasNextPage: boolean;
}

export function GenresClient() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const initialTypeParam = searchParams.get("type");
  const initialType: MediaType =
    initialTypeParam === "tv" || initialTypeParam === "anime"
      ? initialTypeParam
      : "movie";
  const initialGenre = searchParams.get("genre") || "";
  const initialSort = initialType === "anime" ? "TRENDING_DESC" : "popularity.desc";

  const savedLists = getViewCache<GenresListSnap>("genres:lists");
  const initialResKey = `genres:res:${initialType}:${initialGenre}:${initialSort}:1`;
  const initialRes = getViewCache<GenresResultSnap>(initialResKey);

  const [mediaType, setMediaType] = useState<MediaType>(initialType);
  const [selectedGenre, setSelectedGenre] = useState<string>(initialGenre);
  const [sort, setSort] = useState<string>(initialSort);
  const [page, setPage] = useState<number>(1);

  const [movieGenres, setMovieGenres] = useState<GenreItem[]>(
    () => savedLists?.movieGenres || []
  );
  const [tvGenres, setTvGenres] = useState<GenreItem[]>(
    () => savedLists?.tvGenres || []
  );
  const [animeGenres, setAnimeGenres] = useState<GenreItem[]>(
    () => savedLists?.animeGenres || []
  );
  const [genresLoading, setGenresLoading] = useState<boolean>(!savedLists);

  const [items, setItems] = useState<MediaItem[]>(() => initialRes?.items || []);
  const [totalPages, setTotalPages] = useState<number>(initialRes?.totalPages || 1);
  const [hasNextPage, setHasNextPage] = useState<boolean>(
    initialRes?.hasNextPage || false
  );
  const [loading, setLoading] = useState<boolean>(!initialRes);
  const [error, setError] = useState<string | null>(null);

  const hasTmdb = hasValidTmdbKey();

  useEffect(() => {
    const paramType = searchParams.get("type");
    const nextType: MediaType =
      paramType === "tv" || paramType === "anime" ? paramType : "movie";
    const nextGenre = searchParams.get("genre") || "";
    Promise.resolve().then(() => {
      setMediaType(nextType);
      setSelectedGenre(nextGenre);
      setSort(nextType === "anime" ? "TRENDING_DESC" : "popularity.desc");
      setPage(1);
    });
  }, [searchParams]);

  useEffect(() => {
    if (savedLists) return;
    let active = true;
    Promise.resolve().then(() => {
      if (active) setGenresLoading(true);
    });

    Promise.all([
      hasTmdb ? getMovieGenres().catch(() => []) : Promise.resolve([]),
      hasTmdb ? getTvGenres().catch(() => []) : Promise.resolve([]),
      getAnimeGenres().catch(() => []),
    ]).then(([mGenres, tGenres, aGenres]) => {
      if (!active) return;
      const mappedAnime = aGenres
        .filter((g) => g !== "Hentai")
        .map((g) => ({ id: g, name: g }));
      setMovieGenres(mGenres);
      setTvGenres(tGenres);
      setAnimeGenres(mappedAnime);
      setViewCache<GenresListSnap>("genres:lists", {
        movieGenres: mGenres,
        tvGenres: tGenres,
        animeGenres: mappedAnime,
      });
      setGenresLoading(false);
    });

    return () => {
      active = false;
    };
  }, [hasTmdb, savedLists]);

  const activeGenres =
    mediaType === "movie"
      ? movieGenres
      : mediaType === "tv"
      ? tvGenres
      : animeGenres;

  const updateRoute = useCallback(
    (nextType: MediaType, nextGenre: string) => {
      const params = new URLSearchParams();
      params.set("type", nextType);
      if (nextGenre) params.set("genre", nextGenre);
      router.replace(`/genres?${params.toString()}`, { scroll: false });
    },
    [router]
  );

  const handleSelectType = (nextType: MediaType) => {
    setMediaType(nextType);
    setSelectedGenre("");
    setSort(nextType === "anime" ? "TRENDING_DESC" : "popularity.desc");
    setPage(1);
    updateRoute(nextType, "");
  };

  const handleSelectGenre = (genreId: string) => {
    setSelectedGenre(genreId);
    setPage(1);
    updateRoute(mediaType, genreId);
  };

  const loadResults = useCallback(async () => {
    if (mediaType !== "anime" && !hasTmdb) {
      setItems([]);
      setLoading(false);
      return;
    }

    const resKey = `genres:res:${mediaType}:${selectedGenre}:${sort}:${page}`;
    const cached = getViewCache<GenresResultSnap>(resKey);
    if (cached) {
      setItems(cached.items);
      setTotalPages(cached.totalPages);
      setHasNextPage(cached.hasNextPage);
      setLoading(false);
      setError(null);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      let nextItems: MediaItem[] = [];
      let nextTotalPages = 1;
      let nextHasNextPage = false;

      if (mediaType === "movie") {
        const data = await discoverMovies({
          page,
          genre: selectedGenre,
          sort,
        });
        nextItems = data.results || [];
        nextTotalPages = Math.min(data.total_pages || 1, 500);
        nextHasNextPage = page < nextTotalPages;
      } else if (mediaType === "tv") {
        const data = await discoverTv({
          page,
          genre: selectedGenre,
          sort:
            sort === "primary_release_date.desc" ? "first_air_date.desc" : sort,
        });
        nextItems = data.results || [];
        nextTotalPages = Math.min(data.total_pages || 1, 500);
        nextHasNextPage = page < nextTotalPages;
      } else {
        const data = await discoverAnime({
          page,
          perPage: 24,
          genre: selectedGenre || undefined,
          sort,
        });
        nextItems = data.results || [];
        nextTotalPages = data.pageInfo?.lastPage || 1;
        nextHasNextPage = Boolean(data.pageInfo?.hasNextPage);
      }

      setViewCache<GenresResultSnap>(resKey, {
        items: nextItems,
        totalPages: nextTotalPages,
        hasNextPage: nextHasNextPage,
      });
      setItems(nextItems);
      setTotalPages(nextTotalPages);
      setHasNextPage(nextHasNextPage);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load titles.");
    } finally {
      setLoading(false);
    }
  }, [mediaType, hasTmdb, page, selectedGenre, sort]);

  useEffect(() => {
    Promise.resolve().then(() => loadResults());
  }, [loadResults]);

  const handlePageChange = (nextPage: number) => {
    setPage(nextPage);
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const selectedGenreName =
    activeGenres.find((g) => String(g.id) === String(selectedGenre))?.name ||
    "All Genres";

  const mediaLabel =
    mediaType === "movie"
      ? "Movies"
      : mediaType === "tv"
      ? "TV Shows"
      : "Anime";

  return (
    <div className="screen-container">
      <div className="screen-header">
        <h1 className="screen-title">Browse by Genre</h1>
      </div>

      <div className="library-tabs" role="tablist" aria-label="Media category">
        {(
          [
            { id: "movie", label: "Movies" },
            { id: "tv", label: "TV Shows" },
            { id: "anime", label: "Anime" },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={mediaType === tab.id}
            className={`chip-button${mediaType === tab.id ? " is-selected" : ""}`}
            onClick={() => handleSelectType(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {genresLoading ? (
        <LoadingState message="Loading genres…" />
      ) : (
        <div className="genre-grid" aria-label={`${mediaLabel} genres`}>
          <button
            type="button"
            className={`chip-button${selectedGenre === "" ? " is-selected" : ""}`}
            onClick={() => handleSelectGenre("")}
          >
            All {mediaLabel}
          </button>
          {activeGenres.map((g) => {
            const gId = String(g.id);
            const isSelected = selectedGenre === gId;
            return (
              <button
                key={`${mediaType}:${gId}`}
                type="button"
                className={`chip-button${isSelected ? " is-selected" : ""}`}
                onClick={() => handleSelectGenre(gId)}
              >
                {g.name}
              </button>
            );
          })}
        </div>
      )}

      <div className="genre-toolbar">
        <h2 className="genre-results-heading">
          {selectedGenreName} · {mediaLabel}
        </h2>

        <div className="filter-group">
          <label htmlFor="genre-sort">Sort</label>
          <select
            id="genre-sort"
            className="filter-select"
            value={sort}
            onChange={(e) => {
              setSort(e.target.value);
              setPage(1);
            }}
          >
            {mediaType === "anime" ? (
              <>
                <option value="TRENDING_DESC">Trending</option>
                <option value="POPULARITY_DESC">Most Popular</option>
                <option value="SCORE_DESC">Top Rated</option>
              </>
            ) : (
              <>
                <option value="popularity.desc">Popularity</option>
                <option value="vote_average.desc">Top Rated</option>
                <option value="primary_release_date.desc">Newest</option>
              </>
            )}
          </select>
        </div>
      </div>

      {mediaType !== "anime" && !hasTmdb ? (
        <EmptyState
          title="TMDB API Key Required"
          subtitle="Set NEXT_PUBLIC_TMDB_API_KEY in .env.local to browse movie and TV genres."
        />
      ) : loading ? (
        <LoadingState message={`Loading ${selectedGenreName.toLowerCase()}…`} />
      ) : error ? (
        <ErrorState message={error} onRetry={loadResults} />
      ) : !items.length ? (
        <EmptyState
          title="No titles found"
          subtitle="Try selecting another genre or media category."
        />
      ) : (
        <>
          <div className="poster-grid">
            {items.map((item) => (
              <MovieCard
                key={`${item.source}:${item.mediaType}:${item.contentId}`}
                item={item}
              />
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
              <span>
                {mediaType === "anime"
                  ? `Page ${page}`
                  : `Page ${page} of ${totalPages}`}
              </span>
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
