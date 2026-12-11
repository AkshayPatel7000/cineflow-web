"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { InfiniteScrollSentinel } from "@/components/InfiniteScrollSentinel";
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
import { appendUniqueMedia } from "@/lib/format";
import type { GenreItem, MediaItem, MediaType } from "@/lib/types";
import { getViewCache, setViewCache } from "@/lib/view-cache";

interface GenresListSnap {
  movieGenres: GenreItem[];
  tvGenres: GenreItem[];
  animeGenres: GenreItem[];
}

interface GenresResultSnap {
  items: MediaItem[];
  page: number;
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
  const initialResKey = `genres:res:${initialType}:${initialGenre}:${initialSort}`;
  const initialRes = getViewCache<GenresResultSnap>(initialResKey);

  const [mediaType, setMediaType] = useState<MediaType>(initialType);
  const [selectedGenre, setSelectedGenre] = useState<string>(initialGenre);
  const [sort, setSort] = useState<string>(initialSort);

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

  const [page, setPage] = useState<number>(initialRes?.page || 1);
  const [hasNextPage, setHasNextPage] = useState<boolean>(
    initialRes?.hasNextPage || false
  );
  const [items, setItems] = useState<MediaItem[]>(() => initialRes?.items || []);
  const [loading, setLoading] = useState<boolean>(!initialRes);
  const [loadingMore, setLoadingMore] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [loadMoreError, setLoadMoreError] = useState<string | null>(null);

  const tokenRef = useRef(0);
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
    updateRoute(nextType, "");
  };

  const handleSelectGenre = (genreId: string) => {
    setSelectedGenre(genreId);
    updateRoute(mediaType, genreId);
  };

  const fetchGenresPage = useCallback(
    async (targetPage: number) => {
      if (mediaType === "movie") {
        const data = await discoverMovies({
          page: targetPage,
          genre: selectedGenre,
          sort,
        });
        const totalPages = Math.min(data.total_pages || 1, 500);
        return {
          items: data.results || [],
          hasNextPage: targetPage < totalPages,
        };
      }
      if (mediaType === "tv") {
        const data = await discoverTv({
          page: targetPage,
          genre: selectedGenre,
          sort:
            sort === "primary_release_date.desc" ? "first_air_date.desc" : sort,
        });
        const totalPages = Math.min(data.total_pages || 1, 500);
        return {
          items: data.results || [],
          hasNextPage: targetPage < totalPages,
        };
      }
      const data = await discoverAnime({
        page: targetPage,
        perPage: 24,
        genre: selectedGenre || undefined,
        sort,
      });
      return {
        items: data.results || [],
        hasNextPage: Boolean(data.pageInfo?.hasNextPage),
      };
    },
    [mediaType, selectedGenre, sort]
  );

  const loadInitial = useCallback(async () => {
    if (mediaType !== "anime" && !hasTmdb) {
      setItems([]);
      setLoading(false);
      return;
    }

    const resKey = `genres:res:${mediaType}:${selectedGenre}:${sort}`;
    const cached = getViewCache<GenresResultSnap>(resKey);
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
      const res = await fetchGenresPage(1);
      if (token !== tokenRef.current) return;
      setViewCache<GenresResultSnap>(resKey, {
        items: res.items,
        page: 1,
        hasNextPage: res.hasNextPage,
      });
      setItems(res.items);
      setPage(1);
      setHasNextPage(res.hasNextPage);
    } catch (err) {
      if (token !== tokenRef.current) return;
      setError(err instanceof Error ? err.message : "Failed to load titles.");
    } finally {
      if (token === tokenRef.current) setLoading(false);
    }
  }, [mediaType, hasTmdb, selectedGenre, sort, fetchGenresPage]);

  useEffect(() => {
    Promise.resolve().then(() => loadInitial());
  }, [loadInitial]);

  const loadMore = useCallback(async () => {
    if ((mediaType !== "anime" && !hasTmdb) || loading || loadingMore || !hasNextPage) {
      return;
    }
    const nextPage = page + 1;
    const token = tokenRef.current;
    const resKey = `genres:res:${mediaType}:${selectedGenre}:${sort}`;

    setLoadingMore(true);
    setLoadMoreError(null);

    try {
      const res = await fetchGenresPage(nextPage);
      if (token !== tokenRef.current) return;
      setItems((prev) => {
        const merged = appendUniqueMedia(prev, res.items);
        setViewCache<GenresResultSnap>(resKey, {
          items: merged,
          page: nextPage,
          hasNextPage: res.hasNextPage,
        });
        return merged;
      });
      setPage(nextPage);
      setHasNextPage(res.hasNextPage);
    } catch (err) {
      if (token !== tokenRef.current) return;
      setLoadMoreError(err instanceof Error ? err.message : "Failed to load more.");
    } finally {
      if (token === tokenRef.current) setLoadingMore(false);
    }
  }, [
    mediaType,
    hasTmdb,
    loading,
    loadingMore,
    hasNextPage,
    page,
    selectedGenre,
    sort,
    fetchGenresPage,
  ]);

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
            onChange={(e) => setSort(e.target.value)}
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
        <ErrorState message={error} onRetry={loadInitial} />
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
