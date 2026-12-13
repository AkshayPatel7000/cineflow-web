"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { FilterSearchInput } from "@/components/FilterSearchInput";
import { FilmIcon, StarIcon, TvIcon } from "@/components/Icons";
import { getPosterUrl } from "@/lib/api/image";
import { hasValidTmdbKey } from "@/lib/config";
import { formatRating } from "@/lib/format";
import { useDebouncedValue } from "@/lib/hooks";
import type { MediaItem } from "@/lib/types";
import {
  resolveUniverseEntryMedia,
  searchDynamicUniverses,
  SHARED_UNIVERSES,
  UNIVERSE_CATEGORIES,
  type SharedUniverse,
  type UniverseCategory,
  type UniverseEntry,
} from "@/lib/universes";

type SequenceOrder = "chronology" | "release";
type MediaKindFilter = "all" | "movie" | "tv";

function getEntryKey(universeId: string, entry: UniverseEntry): string {
  return `${universeId}:${entry.mediaType}:${entry.title}:${entry.releaseYear}`;
}

export function UniversesClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const urlUniverse = searchParams.get("u") || "";

  const [category, setCategory] = useState<UniverseCategory>("all");
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search, 250).trim().toLowerCase();
  const [order, setOrder] = useState<SequenceOrder>("chronology");
  const [mediaFilter, setMediaFilter] = useState<MediaKindFilter>("all");
  const [resolvedMap, setResolvedMap] = useState<Record<string, MediaItem | null>>({});
  const [resolving, setResolving] = useState(false);
  const [dynamicUniverses, setDynamicUniverses] = useState<SharedUniverse[]>([]);
  const [searchingCollections, setSearchingCollections] = useState(false);

  useEffect(() => {
    if (debouncedSearch.length < 2 || !hasValidTmdbKey()) {
      Promise.resolve().then(() => {
        setDynamicUniverses([]);
        setSearchingCollections(false);
      });
      return;
    }

    let cancelled = false;
    Promise.resolve().then(() => {
      if (!cancelled) setSearchingCollections(true);
    });

    searchDynamicUniverses(debouncedSearch)
      .then((cols) => {
        if (!cancelled) {
          setDynamicUniverses(cols);
        }
      })
      .finally(() => {
        if (!cancelled) setSearchingCollections(false);
      });

    return () => {
      cancelled = true;
    };
  }, [debouncedSearch]);

  const filteredUniverses = useMemo(() => {
    const curatedMatches = SHARED_UNIVERSES.filter((u) => {
      if (category !== "all" && u.category !== category) return false;
      if (!debouncedSearch) return true;
      const inMeta =
        u.name.toLowerCase().includes(debouncedSearch) ||
        u.shortName.toLowerCase().includes(debouncedSearch) ||
        u.tagline.toLowerCase().includes(debouncedSearch);
      if (inMeta) return true;
      return u.entries.some((e) => e.title.toLowerCase().includes(debouncedSearch));
    });

    if (!debouncedSearch) return curatedMatches;

    // Merge dynamic TMDB collections that don't duplicate a curated universe name
    const existingNames = new Set(
      curatedMatches.map((u) => u.shortName.toLowerCase())
    );
    const extraCols = dynamicUniverses.filter(
      (d) => !existingNames.has(d.shortName.toLowerCase())
    );
    return [...curatedMatches, ...extraCols];
  }, [category, debouncedSearch, dynamicUniverses]);

  const activeUniverse: SharedUniverse | undefined = useMemo(() => {
    if (urlUniverse) {
      const found = filteredUniverses.find((u) => u.id === urlUniverse);
      if (found) return found;
      const anyFound =
        SHARED_UNIVERSES.find((u) => u.id === urlUniverse) ||
        dynamicUniverses.find((u) => u.id === urlUniverse);
      if (anyFound && !debouncedSearch && category === "all") return anyFound;
    }
    return filteredUniverses[0] || SHARED_UNIVERSES[0];
  }, [urlUniverse, filteredUniverses, dynamicUniverses, debouncedSearch, category]);

  const selectUniverse = (id: string) => {
    setMediaFilter("all");
    router.replace(`/universes?u=${encodeURIComponent(id)}`, { scroll: false });
  };

  useEffect(() => {
    if (!activeUniverse || !hasValidTmdbKey()) return;
    let cancelled = false;
    Promise.resolve().then(() => {
      if (!cancelled) setResolving(true);
    });

    const entries = activeUniverse.entries;
    const batchSize = 6;

    (async () => {
      for (let i = 0; i < entries.length; i += batchSize) {
        if (cancelled) return;
        const batch = entries.slice(i, i + batchSize);
        const results = await Promise.all(
          batch.map(async (entry) => {
            const key = getEntryKey(activeUniverse.id, entry);
            const media = await resolveUniverseEntryMedia(entry);
            return [key, media] as const;
          })
        );
        if (cancelled) return;
        setResolvedMap((prev) => {
          const next = { ...prev };
          for (const [k, v] of results) {
            next[k] = v;
          }
          return next;
        });
      }
      if (!cancelled) setResolving(false);
    })();

    return () => {
      cancelled = true;
    };
  }, [activeUniverse]);

  const orderedEntries = useMemo(() => {
    if (!activeUniverse) return [];
    let list = [...activeUniverse.entries];
    if (mediaFilter !== "all") {
      list = list.filter((e) => e.mediaType === mediaFilter);
    }
    if (debouncedSearch && !activeUniverse.name.toLowerCase().includes(debouncedSearch)) {
      const titleMatches = list.filter((e) =>
        e.title.toLowerCase().includes(debouncedSearch)
      );
      if (titleMatches.length > 0) list = titleMatches;
    }
    if (order === "release") {
      list.sort((a, b) => a.releaseYear - b.releaseYear || a.chronologyOrder - b.chronologyOrder);
    } else {
      list.sort((a, b) => a.chronologyOrder - b.chronologyOrder);
    }
    return list;
  }, [activeUniverse, order, mediaFilter, debouncedSearch]);

  const hasMovies = activeUniverse?.entries.some((e) => e.mediaType === "movie") ?? false;
  const hasTv = activeUniverse?.entries.some((e) => e.mediaType === "tv") ?? false;

  return (
    <div className="screen-container">
      <div className="screen-header">
        <div>
          <p className="eyebrow">CHRONOLOGY &amp; WATCH ORDER</p>
          <h1 className="screen-title">Shared Universes</h1>
        </div>
      </div>

      <div className="filter-bar">
        <FilterSearchInput
          id="universe-search"
          value={search}
          placeholder="Search any universe or franchise (e.g. Insidious, John Wick, Matrix)…"
          onChange={setSearch}
        />
        {search && (
          <button
            type="button"
            className="filter-reset-btn"
            onClick={() => {
              setSearch("");
              setCategory("all");
            }}
          >
            Clear
          </button>
        )}
      </div>

      <div className="universe-category-strip" role="tablist" aria-label="Universe categories">
        {UNIVERSE_CATEGORIES.map((c) => (
          <button
            key={c.id}
            type="button"
            role="tab"
            aria-selected={category === c.id}
            className={`chip-button${category === c.id ? " is-selected" : ""}`}
            onClick={() => setCategory(c.id)}
          >
            {c.label}
          </button>
        ))}
      </div>

      {filteredUniverses.length === 0 ? (
        <div className="empty-state">
          <h3>
            {searchingCollections
              ? `Searching universes for "${search.trim()}"…`
              : "No matching universes"}
          </h3>
          <p>
            {searchingCollections
              ? "Checking TMDB film collections and franchises…"
              : "Try a different search term or category filter."}
          </p>
        </div>
      ) : (
        <>
          <div className="universe-selector-strip" role="list" aria-label="Select shared universe">
            {filteredUniverses.map((u) => {
              const isSelected = activeUniverse?.id === u.id;
              return (
                <button
                  key={u.id}
                  type="button"
                  className={`universe-pill-card${isSelected ? " is-selected" : ""}`}
                  onClick={() => selectUniverse(u.id)}
                >
                  <span className="universe-pill-name">{u.shortName}</span>
                  <span className="universe-pill-meta">
                    {u.entries.length} Titles · {u.originYear}
                  </span>
                </button>
              );
            })}
          </div>

          {activeUniverse && (
            <section className="universe-detail-panel" aria-label={activeUniverse.name}>
              <div className="universe-banner">
                <div className="universe-banner-info">
                  <span className="universe-banner-eyebrow">
                    {activeUniverse.tagline}
                  </span>
                  <h2 className="universe-banner-title">{activeUniverse.name}</h2>
                  <p className="universe-banner-desc">{activeUniverse.description}</p>
                </div>

                <div className="universe-controls">
                  <div className="universe-segmented" role="group" aria-label="Sort order">
                    <button
                      type="button"
                      className={`universe-seg-btn${order === "chronology" ? " is-active" : ""}`}
                      onClick={() => setOrder("chronology")}
                    >
                      Chronological Order
                    </button>
                    <button
                      type="button"
                      className={`universe-seg-btn${order === "release" ? " is-active" : ""}`}
                      onClick={() => setOrder("release")}
                    >
                      Release Order
                    </button>
                  </div>

                  {hasMovies && hasTv && (
                    <div className="universe-segmented" role="group" aria-label="Media type filter">
                      <button
                        type="button"
                        className={`universe-seg-btn${mediaFilter === "all" ? " is-active" : ""}`}
                        onClick={() => setMediaFilter("all")}
                      >
                        All
                      </button>
                      <button
                        type="button"
                        className={`universe-seg-btn${mediaFilter === "movie" ? " is-active" : ""}`}
                        onClick={() => setMediaFilter("movie")}
                      >
                        Movies
                      </button>
                      <button
                        type="button"
                        className={`universe-seg-btn${mediaFilter === "tv" ? " is-active" : ""}`}
                        onClick={() => setMediaFilter("tv")}
                      >
                        Series
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <div className="universe-timeline">
                {orderedEntries.map((entry, idx) => {
                  const key = getEntryKey(activeUniverse.id, entry);
                  const media = entry.resolvedMedia ?? resolvedMap[key];
                  const posterUrl = media ? getPosterUrl(media) : "";
                  const rating = media ? formatRating(media) : "";
                  const href = media
                    ? `/details/tmdb/${encodeURIComponent(
                        entry.mediaType
                      )}/${encodeURIComponent(String(media.contentId ?? media.id))}`
                    : `/search?q=${encodeURIComponent(entry.searchQuery || entry.title)}`;

                  const seqNum =
                    order === "chronology" ? entry.chronologyOrder : idx + 1;

                  return (
                    <Link
                      key={key}
                      href={href}
                      prefetch={false}
                      className="universe-timeline-card"
                    >
                      <div className="universe-seq-col">
                        <span className="universe-seq-num">
                          #{String(seqNum).padStart(2, "0")}
                        </span>
                        <span className="universe-timeline-era">
                          {entry.timelineLabel}
                        </span>
                      </div>

                      <div className="universe-card-poster">
                        {posterUrl ? (
                          <img src={posterUrl} alt={entry.title} loading="lazy" />
                        ) : resolving && media === undefined ? (
                          <div className="skeleton-box universe-poster-skel" />
                        ) : (
                          <div className="universe-poster-fallback">
                            {entry.mediaType === "tv" ? (
                              <TvIcon size={20} />
                            ) : (
                              <FilmIcon size={20} />
                            )}
                          </div>
                        )}
                      </div>

                      <div className="universe-card-body">
                        <div className="universe-card-top">
                          <h3 className="universe-card-title">{entry.title}</h3>
                          <div className="universe-card-badges">
                            <span className="universe-type-badge">
                              {entry.mediaType === "tv" ? "Series" : "Movie"}
                            </span>
                            <span className="universe-year-badge">
                              {entry.releaseYear}
                            </span>
                            {rating && (
                              <span className="universe-rating-badge">
                                <StarIcon size={11} />
                                {rating}
                              </span>
                            )}
                          </div>
                        </div>

                        {(entry.group || entry.note) && (
                          <p className="universe-card-note">
                            {entry.group && (
                              <strong className="universe-card-group">
                                {entry.group}
                                {entry.note ? " · " : ""}
                              </strong>
                            )}
                            {entry.note}
                          </p>
                        )}
                      </div>
                    </Link>
                  );
                })}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
