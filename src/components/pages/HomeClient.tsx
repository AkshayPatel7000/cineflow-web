"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ContentRow } from "@/components/ContentRow";
import { HeroBanner } from "@/components/HeroBanner";
import { ArrowRightIcon, ChevronLeftIcon, ChevronRightIcon } from "@/components/Icons";
import { MovieCard } from "@/components/MovieCard";
import { EmptyState, ErrorState, LoadingState } from "@/components/StateViews";
import { getAnimeGenres, getTrendingAnime } from "@/lib/api/anilist";
import { tmdbImageUrl } from "@/lib/api/image";
import {
  discoverMovies,
  discoverTv,
  getMovieGenres,
  getPopularTv,
  getTopRatedMovies,
  getTrending,
  getTvGenres,
} from "@/lib/api/tmdb";
import { hasValidTmdbKey } from "@/lib/config";
import { normalizeItem } from "@/lib/format";
import { getContinueWatching } from "@/lib/history";
import {
  detectDefaultRegion,
  getPlatformProviderId,
  getPlatformQueryRegion,
  OTT_FILTER_REGIONS,
  OTT_PLATFORMS,
} from "@/lib/ott";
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

  // OTT Platform filter state
  const [ottMediaType, setOttMediaType] = useState<"movie" | "tv">("movie");
  const [ottRegion, setOttRegion] = useState<string>("IN");
  const [selectedOttSlug, setSelectedOttSlug] = useState<string>("netflix");
  const [ottItems, setOttItems] = useState<MediaItem[]>([]);
  const [ottLoading, setOttLoading] = useState<boolean>(false);
  const ottStripRef = useRef<HTMLDivElement | null>(null);
  const ottTokenRef = useRef(0);

  const hasTmdb = hasValidTmdbKey();

  useEffect(() => {
    const detected = detectDefaultRegion(OTT_FILTER_REGIONS.map((r) => r.code));
    Promise.resolve().then(() => setOttRegion(detected));
  }, []);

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

  // Fetch Movies/TV Shows for selected OTT platform
  useEffect(() => {
    if (!hasTmdb) return;
    const platform =
      OTT_PLATFORMS.find((p) => p.slug === selectedOttSlug) || OTT_PLATFORMS[0];
    const queryRegion = getPlatformQueryRegion(platform, ottRegion);
    const providerId = getPlatformProviderId(platform, queryRegion);
    const token = ++ottTokenRef.current;

    Promise.resolve().then(() => {
      if (token === ottTokenRef.current) setOttLoading(true);
    });

    const req =
      ottMediaType === "tv"
        ? discoverTv({
            page: 1,
            watchProvider: providerId,
            watchRegion: queryRegion,
            sort: "popularity.desc",
          })
        : discoverMovies({
            page: 1,
            watchProvider: providerId,
            watchRegion: queryRegion,
            sort: "popularity.desc",
          });

    req
      .then((res) => {
        if (token !== ottTokenRef.current) return;
        setOttItems(res.results || []);
        setOttLoading(false);
      })
      .catch(() => {
        if (token !== ottTokenRef.current) return;
        setOttItems([]);
        setOttLoading(false);
      });
  }, [hasTmdb, selectedOttSlug, ottMediaType, ottRegion]);

  if (loading) {
    return <LoadingState message="Preparing your cinema…" />;
  }

  const featured =
    trendingMovies[0] ||
    popularTv[0] ||
    trendingAnime[0] ||
    watchlist[0] ||
    null;

  const activePlatform =
    OTT_PLATFORMS.find((p) => p.slug === selectedOttSlug) || OTT_PLATFORMS[0];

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

  const scrollOttStrip = (dir: -1 | 1) => {
    const el = ottStripRef.current;
    if (!el) return;
    el.scrollBy({
      left: dir * Math.max(320, Math.floor(el.clientWidth * 0.75)),
      behavior: "smooth",
    });
  };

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

        {/* Filter Movies & TV Shows by OTT Platform */}
        {hasTmdb && (
          <section className="ott-home-section" aria-label="Browse by streaming platform">
            <div className="row-heading">
              <h2>Streaming Platforms</h2>
              <div className="ott-home-controls">
                <div className="home-genre-tabs">
                  <button
                    type="button"
                    className={`chip-button${ottMediaType === "movie" ? " is-selected" : ""}`}
                    style={{ padding: "6px 14px", fontSize: "13px" }}
                    onClick={() => setOttMediaType("movie")}
                  >
                    Movies
                  </button>
                  <button
                    type="button"
                    className={`chip-button${ottMediaType === "tv" ? " is-selected" : ""}`}
                    style={{ padding: "6px 14px", fontSize: "13px" }}
                    onClick={() => setOttMediaType("tv")}
                  >
                    TV Shows
                  </button>
                </div>

                <select
                  aria-label="OTT platform region"
                  className="ott-region-compact"
                  value={ottRegion}
                  onChange={(e) => setOttRegion(e.target.value)}
                >
                  {OTT_FILTER_REGIONS.map((r) => (
                    <option key={r.code} value={r.code}>
                      {r.code}
                    </option>
                  ))}
                </select>

                <Link
                  href={`/${ottMediaType === "tv" ? "tv" : "movies"}?provider=${encodeURIComponent(
                    activePlatform.slug
                  )}&region=${encodeURIComponent(
                    getPlatformQueryRegion(activePlatform, ottRegion)
                  )}`}
                  className="row-count"
                  style={{ display: "inline-flex", alignItems: "center", gap: "4px" }}
                >
                  <span>All on {activePlatform.name}</span>
                  <ArrowRightIcon size={13} />
                </Link>
              </div>
            </div>

            <div className="ott-filter-pills" role="tablist" aria-label="Choose OTT platform">
              {OTT_PLATFORMS.map((platform) => {
                const isSelected = platform.slug === selectedOttSlug;
                return (
                  <button
                    key={platform.slug}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    className={`ott-filter-pill${isSelected ? " is-selected" : ""}`}
                    onClick={() => setSelectedOttSlug(platform.slug)}
                  >
                    <span className="ott-filter-logo">
                      <Image
                        unoptimized
                        src={tmdbImageUrl(platform.logoPath, "w92")}
                        alt=""
                        fill
                        sizes="26px"
                        style={{ objectFit: "cover" }}
                      />
                    </span>
                    <span>{platform.name}</span>
                  </button>
                );
              })}
            </div>

            {ottLoading ? (
              <LoadingState message={`Loading ${activePlatform.name} catalogue…`} />
            ) : !ottItems.length ? (
              <EmptyState
                title={`No ${ottMediaType === "tv" ? "TV shows" : "movies"} found on ${activePlatform.name}`}
                subtitle="Try switching between Movies and TV Shows or choosing another region."
              />
            ) : (
              <div>
                <div className="row-heading" style={{ marginBottom: "6px" }}>
                  <span className="row-count">
                    Popular on {activePlatform.name} ·{" "}
                    {ottMediaType === "tv" ? "TV Shows" : "Movies"}
                  </span>
                  <div className="row-scroll-controls">
                    <button
                      type="button"
                      className="row-scroll-btn"
                      aria-label={`Scroll ${activePlatform.name} left`}
                      onClick={() => scrollOttStrip(-1)}
                    >
                      <ChevronLeftIcon size={15} />
                    </button>
                    <button
                      type="button"
                      className="row-scroll-btn"
                      aria-label={`Scroll ${activePlatform.name} right`}
                      onClick={() => scrollOttStrip(1)}
                    >
                      <ChevronRightIcon size={15} />
                    </button>
                  </div>
                </div>
                <div ref={ottStripRef} className="poster-strip">
                  {ottItems.map((item) => (
                    <MovieCard
                      key={`ott:${activePlatform.slug}:${item.mediaType}:${item.contentId}`}
                      item={item}
                    />
                  ))}
                </div>
              </div>
            )}
          </section>
        )}

        {(movieGenres.length > 0 || tvGenres.length > 0 || animeGenres.length > 0) && (
          <section className="genre-browse-section" aria-label="Browse by genre">
            <div className="row-heading">
              <h2>Browse by Genre</h2>
              <div className="row-heading-right">
                <div className="home-genre-tabs">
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
