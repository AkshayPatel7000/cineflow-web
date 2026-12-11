"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ContentRow } from "@/components/ContentRow";
import { HeroBanner } from "@/components/HeroBanner";
import { ArrowRightIcon } from "@/components/Icons";
import { EmptyState, ErrorState, LoadingState } from "@/components/StateViews";
import { getAnimeGenres, getTrendingAnime } from "@/lib/api/anilist";
import {
  getMovieGenres,
  getPopularTv,
  getTopRatedMovies,
  getTrending,
  getTvGenres,
} from "@/lib/api/tmdb";
import { hasValidTmdbKey } from "@/lib/config";
import { normalizeItem } from "@/lib/format";
import { getContinueWatching } from "@/lib/history";
import type { GenreItem, MediaItem, MediaType } from "@/lib/types";
import { getAllWatchlist } from "@/lib/watchlist";

function safeCall<T>(promise: Promise<T>, fallback: T): Promise<T> {
  return promise.catch(() => fallback);
}

export function HomeClient() {
  const [loading, setLoading] = useState(true);
  const [continueWatching, setContinueWatching] = useState<MediaItem[]>([]);
  const [watchlist, setWatchlist] = useState<MediaItem[]>([]);
  const [trendingMovies, setTrendingMovies] = useState<MediaItem[]>([]);
  const [popularTv, setPopularTv] = useState<MediaItem[]>([]);
  const [topRatedMovies, setTopRatedMovies] = useState<MediaItem[]>([]);
  const [trendingAnime, setTrendingAnime] = useState<MediaItem[]>([]);

  const [genreTab, setGenreTab] = useState<MediaType>("movie");
  const [movieGenres, setMovieGenres] = useState<GenreItem[]>([]);
  const [tvGenres, setTvGenres] = useState<GenreItem[]>([]);
  const [animeGenres, setAnimeGenres] = useState<GenreItem[]>([]);

  const hasTmdb = hasValidTmdbKey();

  const loadHome = useCallback(async () => {
    setLoading(true);
    const [cw, wl, tm, ptv, trm, ta, mg, tg, ag] = await Promise.all([
      safeCall(getContinueWatching(20), []),
      safeCall(getAllWatchlist(), []),
      hasTmdb
        ? safeCall(getTrending("movie", "week"), { results: [] })
        : Promise.resolve({ results: [] }),
      hasTmdb
        ? safeCall(getPopularTv(1), { results: [] })
        : Promise.resolve({ results: [] }),
      hasTmdb
        ? safeCall(getTopRatedMovies(1), { results: [] })
        : Promise.resolve({ results: [] }),
      safeCall(getTrendingAnime(1, 20), { results: [] }),
      hasTmdb ? safeCall(getMovieGenres(), []) : Promise.resolve([]),
      hasTmdb ? safeCall(getTvGenres(), []) : Promise.resolve([]),
      safeCall(getAnimeGenres(), []),
    ]);

    setContinueWatching(cw.map((item) => normalizeItem(item)));
    setWatchlist(wl.map((item) => normalizeItem(item)));
    setTrendingMovies(tm.results || []);
    setPopularTv(ptv.results || []);
    setTopRatedMovies(trm.results || []);
    setTrendingAnime(ta.results || []);
    setMovieGenres(mg);
    setTvGenres(tg);
    setAnimeGenres(
      ag.filter((g) => g !== "Hentai").map((g) => ({ id: g, name: g }))
    );
    setLoading(false);
  }, [hasTmdb]);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (active) loadHome();
    });
    return () => {
      active = false;
    };
  }, [loadHome]);

  if (loading) {
    return <LoadingState message="Preparing your cinema…" />;
  }

  const featured =
    trendingMovies[0] ||
    popularTv[0] ||
    trendingAnime[0] ||
    watchlist[0] ||
    null;

  const activeGenres =
    genreTab === "movie"
      ? movieGenres
      : genreTab === "tv"
      ? tvGenres
      : animeGenres;

  const rows = [
    { title: "Continue Watching", items: continueWatching },
    { title: "Trending Movies", items: trendingMovies },
    { title: "Popular TV Shows", items: popularTv },
    { title: "Anime Trending", items: trendingAnime },
    { title: "Top Rated Movies", items: topRatedMovies },
    { title: "My Watchlist", items: watchlist },
  ];

  const hasAnyRow = rows.some((r) => r.items.length > 0);

  return (
    <div>
      {featured && <HeroBanner item={featured} />}

      <div className="content-rows">
        {!hasTmdb && (
          <EmptyState
            title="TMDB API Key Required"
            subtitle="Set NEXT_PUBLIC_TMDB_API_KEY in .env.local to load Movies and TV Shows. Anime discovery via AniList is active."
          />
        )}

        {(movieGenres.length > 0 || tvGenres.length > 0 || animeGenres.length > 0) && (
          <section className="genre-browse-section" aria-label="Browse by genre">
            <div className="row-heading">
              <h2>Browse by Genre</h2>
              <div className="row-heading-right">
                <div className="row-scroll-controls">
                  {(
                    [
                      { id: "movie", label: "Movies" },
                      { id: "tv", label: "TV" },
                      { id: "anime", label: "Anime" },
                    ] as const
                  ).map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      className={`chip-button${genreTab === t.id ? " is-selected" : ""}`}
                      style={{ padding: "6px 14px", fontSize: "13px" }}
                      onClick={() => setGenreTab(t.id)}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
                <Link
                  href={`/genres?type=${genreTab}`}
                  className="row-count"
                  style={{ display: "inline-flex", alignItems: "center", gap: "4px" }}
                >
                  <span>All Genres</span>
                  <ArrowRightIcon size={13} />
                </Link>
              </div>
            </div>

            <div className="genre-chips-strip">
              {activeGenres.slice(0, 14).map((g) => (
                <Link
                  key={`${genreTab}:${g.id}`}
                  href={`/genres?type=${genreTab}&genre=${encodeURIComponent(String(g.id))}`}
                  className="chip-button"
                >
                  {g.name}
                </Link>
              ))}
            </div>
          </section>
        )}

        {rows.map((row) =>
          row.items.length > 0 ? (
            <ContentRow key={row.title} title={row.title} items={row.items} />
          ) : null
        )}

        {!hasAnyRow && hasTmdb && (
          <ErrorState
            message="Unable to load catalogue. Check your network connection or API key."
            onRetry={loadHome}
          />
        )}
      </div>
    </div>
  );
}
