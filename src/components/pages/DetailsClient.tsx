"use client";

import React, { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useCineFlow } from "@/components/CineFlowProvider";
import { ContentRow } from "@/components/ContentRow";
import { EpisodeList } from "@/components/EpisodeList";
import {
  CheckIcon,
  ClockIcon,
  CloseIcon,
  ExternalLinkIcon,
  PlayIcon,
  PlusIcon,
  StarIcon,
  UserIcon,
  VideoIcon,
} from "@/components/Icons";
import { EmptyState, ErrorState, LoadingState } from "@/components/StateViews";
import { getAnimeDetails } from "@/lib/api/anilist";
import {
  getBackdropUrl,
  getPosterUrl,
  IMAGE_BLUR_DATA_URL,
  tmdbImageUrl,
} from "@/lib/api/image";
import { getMovieDetails, getTvDetails, normalizeTmdbItem } from "@/lib/api/tmdb";
import { hasValidTmdbKey } from "@/lib/config";
import { formatRating, formatTime, formatYear } from "@/lib/format";
import { getProgress } from "@/lib/history";
import {
  collectRegionProviders,
  detectDefaultRegion,
  getRegionDisplayName,
} from "@/lib/ott";
import type {
  EpisodeProgressRecord,
  HistoryRecord,
  MediaItem,
  MediaSource,
  MediaType,
} from "@/lib/types";
import { getViewCache, setViewCache } from "@/lib/view-cache";
import { isSavedInWatchlist, toggleWatchlist } from "@/lib/watchlist";

interface DetailsSnap {
  item: MediaItem;
  saved: boolean;
  progress: HistoryRecord | null;
  selectedRegion: string;
}

function extractGenreLinks(
  genres: MediaItem["genres"]
): Array<{ id: string; name: string }> {
  if (!Array.isArray(genres) || !genres.length) return [];
  return genres
    .slice(0, 5)
    .map((g) => {
      if (typeof g === "string") return { id: g, name: g };
      if (typeof g === "object" && g?.name) {
        return { id: String(g.id ?? g.name), name: g.name };
      }
      return null;
    })
    .filter((g): g is { id: string; name: string } => Boolean(g));
}

function formatRuntimeMinutes(minutes: number | null | undefined, mediaType: MediaType): string {
  if (!minutes || minutes <= 0) return "";
  if (mediaType === "tv" || mediaType === "anime") {
    return `${minutes}m / ep`;
  }
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

export function DetailsClient() {
  const params = useParams<{ source: string; type: string; id: string }>();
  const { openPlayer, showToast } = useCineFlow();

  const source = decodeURIComponent(params.source || "tmdb") as MediaSource;
  const mediaType = decodeURIComponent(params.type || "movie") as MediaType;
  const id = decodeURIComponent(params.id || "");
  const detailCacheKey = `details:${source}:${mediaType}:${id}`;
  const initialDetail = getViewCache<DetailsSnap>(detailCacheKey);

  const [item, setItem] = useState<MediaItem | null>(() => initialDetail?.item || null);
  const [saved, setSaved] = useState<boolean>(() => initialDetail?.saved || false);
  const [progress, setProgress] = useState<HistoryRecord | null>(
    () => initialDetail?.progress || null
  );
  const [loading, setLoading] = useState(!initialDetail);
  const [error, setError] = useState<string | null>(null);
  const [trailerOpen, setTrailerOpen] = useState(false);
  const [selectedRegion, setSelectedRegion] = useState<string>(
    () => initialDetail?.selectedRegion || ""
  );

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [source, mediaType, id]);

  const loadDetails = useCallback(async (silent = false) => {
    if (!id) {
      setLoading(false);
      return;
    }
    if (!silent) setLoading(true);
    setError(null);
    try {
      let detailed: MediaItem;
      if (mediaType === "anime" || source === "anilist") {
        detailed = await getAnimeDetails(id);
      } else if (!hasValidTmdbKey()) {
        throw new Error(
          "TMDB API key is missing. Set NEXT_PUBLIC_TMDB_API_KEY in .env.local."
        );
      } else if (mediaType === "tv") {
        detailed = await getTvDetails(id);
      } else {
        detailed = await getMovieDetails(id);
      }

      const [isSaved, prog] = await Promise.all([
        isSavedInWatchlist(detailed.source, detailed.mediaType, detailed.contentId).catch(
          () => false
        ),
        getProgress(detailed.source, detailed.contentId, detailed.mediaType).catch(
          () => null
        ),
      ]);

      const availableRegions = detailed.watchProviders
        ? Object.keys(detailed.watchProviders)
        : [];
      const nextRegion =
        availableRegions.length > 0
          ? detectDefaultRegion(availableRegions)
          : "";

      setItem(detailed);
      setSaved(Boolean(isSaved));
      setProgress(prog);
      setSelectedRegion((prev) =>
        prev && availableRegions.includes(prev) ? prev : nextRegion
      );
      setViewCache<DetailsSnap>(detailCacheKey, {
        item: detailed,
        saved: Boolean(isSaved),
        progress: prog,
        selectedRegion: nextRegion,
      });
    } catch (err) {
      if (!silent) {
        setError(err instanceof Error ? err.message : "Failed to load details.");
      }
    } finally {
      setLoading(false);
    }
  }, [id, mediaType, source, detailCacheKey]);

  useEffect(() => {
    const hadSnap = Boolean(getViewCache<DetailsSnap>(detailCacheKey));
    Promise.resolve().then(() => loadDetails(hadSnap));
  }, [loadDetails, detailCacheKey]);

  useEffect(() => {
    if (!trailerOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setTrailerOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [trailerOpen]);

  if (loading) {
    return <LoadingState message="Loading details…" variant="details" />;
  }

  if (error) {
    return (
      <div className="screen-container">
        <ErrorState message={error} onRetry={() => loadDetails(false)} />
      </div>
    );
  }

  if (!item) {
    return (
      <div className="screen-container">
        <EmptyState
          title="Title not found"
          subtitle="Select a movie, series, or anime to view details."
        />
      </div>
    );
  }

  const backdropUrl = getBackdropUrl(item) || getPosterUrl(item);
  const posterUrl = getPosterUrl(item);
  const rating = formatRating(item);
  const year = formatYear(item);
  const runtimeLabel = formatRuntimeMinutes(item.runtime, item.mediaType);
  const genreLinks = extractGenreLinks(item.genres);

  const hasResume = Boolean(
    progress && !progress.completed && progress.currentTime > 0
  );
  const playLabel = hasResume
    ? `Resume (${formatTime(progress!.currentTime)}) in Same Window`
    : "Play in Same Window";

  const launchPlayer = (
    season?: number,
    episode?: number,
    epTitle?: string,
    epProg?: EpisodeProgressRecord | HistoryRecord | null,
    mode: "embed" | "new-tab" = "embed"
  ) => {
    openPlayer(item, {
      season: season || progress?.season || 1,
      episode: episode || progress?.episode || 1,
      episodeTitle: epTitle || "",
      startTime: epProg ? epProg.currentTime : progress ? progress.currentTime : 0,
      mode,
      onClose: () => {
        loadDetails(true);
      },
    });
  };

  const handleWatchTrailer = () => {
    if (!item?.trailerKey) return;
    const ytUrl = `https://www.youtube.com/watch?v=${encodeURIComponent(item.trailerKey)}`;
    const isMobile =
      typeof window !== "undefined" &&
      (/Android|iPhone|iPad|iPod/i.test(navigator.userAgent) ||
        window.matchMedia("(max-width: 768px)").matches);

    if (isMobile) {
      const popup = window.open(ytUrl, "_blank", "noopener,noreferrer");
      if (!popup) {
        window.location.href = ytUrl;
      }
      return;
    }

    setTrailerOpen(true);
  };

  const handleToggleWatchlist = async () => {
    try {
      const res = await toggleWatchlist(item);
      setSaved(res.saved);
      setViewCache<DetailsSnap>(detailCacheKey, {
        item,
        saved: res.saved,
        progress,
        selectedRegion,
      });
      showToast(res.saved ? "Added to My List" : "Removed from My List");
    } catch {
      showToast("Could not update My List");
    }
  };

  const rawSimilar = item.raw?.similar as { results?: unknown[] } | undefined;
  const similarItems: MediaItem[] =
    item.recommendations && item.recommendations.length
      ? item.recommendations
      : Array.isArray(rawSimilar?.results)
      ? rawSimilar.results.map((s) => normalizeTmdbItem(s, item.mediaType))
      : [];

  const facts: Array<{ label: string; value: string }> = [];
  if (item.director) {
    facts.push({
      label: item.mediaType === "tv" ? "Creator" : "Director",
      value: item.director,
    });
  }
  if (item.studios && item.studios.length > 0) {
    facts.push({
      label: item.mediaType === "anime" ? "Studio" : "Production",
      value: item.studios.join(", "),
    });
  }
  if (item.status) {
    facts.push({ label: "Status", value: item.status });
  }
  if (item.numberOfSeasons) {
    facts.push({
      label: "Seasons",
      value: `${item.numberOfSeasons} Season${item.numberOfSeasons > 1 ? "s" : ""}`,
    });
  }
  if (item.originalLanguage) {
    facts.push({ label: "Language", value: item.originalLanguage });
  }

  const availableRegions = item.watchProviders
    ? Object.keys(item.watchProviders).sort((a, b) =>
        getRegionDisplayName(a).localeCompare(getRegionDisplayName(b))
      )
    : [];
  const activeRegion =
    selectedRegion && item.watchProviders?.[selectedRegion]
      ? selectedRegion
      : availableRegions[0] || "";
  const activeRegionData = activeRegion
    ? item.watchProviders?.[activeRegion]
    : undefined;
  const tmdbProviders = collectRegionProviders(
    activeRegionData,
    item.title,
    item.homepage
  );

  const animeStreamingLinks = (item.streamingLinks || []).filter(
    (l) => l && l.url && l.type === "STREAMING"
  );
  const animeInfoSite = (item.streamingLinks || []).find(
    (l) => l && l.url && l.site === "Official Site"
  );
  const showOttSection =
    tmdbProviders.length > 0 ||
    animeStreamingLinks.length > 0 ||
    Boolean(item.homepage) ||
    Boolean(activeRegionData?.link);

  return (
    <div className="details-screen">
      {backdropUrl && (
        <div
          className="details-backdrop"
          style={{ backgroundImage: `url("${backdropUrl}")` }}
        />
      )}

      <div className="details-content">
        <div className="details-hero-grid">
          <div className="details-poster">
            {posterUrl ? (
              <Image
                src={posterUrl}
                alt={item.title}
                fill
                priority
                sizes="230px"
                placeholder="blur"
                blurDataURL={IMAGE_BLUR_DATA_URL}
                style={{ objectFit: "cover" }}
              />
            ) : (
              <div className="poster-placeholder">CF</div>
            )}
          </div>

          <div className="details-info">
            <p className="eyebrow">{(item.mediaType || "movie").toUpperCase()}</p>
            <h1 className="details-title">{item.title}</h1>

            {item.tagline && (
              <p className="details-tagline">&ldquo;{item.tagline}&rdquo;</p>
            )}

            <div className="meta-line">
              {rating && (
                <span className="meta-badge details-meta-item">
                  <StarIcon size={12} />
                  <span>{rating}</span>
                </span>
              )}
              {year && <span>{year}</span>}
              {runtimeLabel && (
                <span className="details-meta-item">
                  <ClockIcon size={14} />
                  <span>{runtimeLabel}</span>
                </span>
              )}
              {item.episodes && <span>{item.episodes} Episodes</span>}
            </div>

            {genreLinks.length > 0 && (
              <div className="details-genre-links">
                {genreLinks.map((g) => (
                  <Link
                    key={g.id}
                    href={`/genres?type=${encodeURIComponent(
                      item.mediaType || "movie"
                    )}&genre=${encodeURIComponent(g.id)}`}
                    prefetch={false}
                    className="details-genre-link"
                  >
                    {g.name}
                  </Link>
                ))}
              </div>
            )}

            <div className="details-actions">
              <button
                type="button"
                className="primary-button details-play-btn"
                onClick={() =>
                  launchPlayer(
                    progress?.season || 1,
                    progress?.episode || 1,
                    "",
                    progress,
                    "embed"
                  )
                }
              >
                <PlayIcon size={15} />
                <span>{playLabel}</span>
              </button>

              <button
                type="button"
                className="secondary-button"
                onClick={() =>
                  launchPlayer(
                    progress?.season || 1,
                    progress?.episode || 1,
                    "",
                    progress,
                    "new-tab"
                  )
                }
              >
                <ExternalLinkIcon size={15} />
                <span>Open in New Tab</span>
              </button>

              {item.trailerKey && (
                <button
                  type="button"
                  className="secondary-button"
                  onClick={handleWatchTrailer}
                >
                  <VideoIcon size={16} />
                  <span>Watch Trailer</span>
                </button>
              )}

              <button
                type="button"
                className="secondary-button"
                onClick={handleToggleWatchlist}
              >
                {saved ? <CheckIcon size={16} /> : <PlusIcon size={16} />}
                <span>{saved ? "In My List" : "My List"}</span>
              </button>
            </div>

            <p className="details-overview">
              {item.overview || "No synopsis available."}
            </p>

            {facts.length > 0 && (
              <div className="details-facts">
                {facts.map((f) => (
                  <div key={f.label}>
                    <span className="details-fact-label">{f.label}</span>
                    <span className="details-fact-value">{f.value}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {(showOttSection ||
          item.mediaType === "tv" ||
          item.mediaType === "anime" ||
          (item.cast && item.cast.length > 0) ||
          similarItems.length > 0) && (
          <nav className="details-jump-nav" aria-label="Jump to section">
            {showOttSection && (
              <a href="#details-ott" className="details-jump-pill">
                Where to Watch
              </a>
            )}
            {(item.mediaType === "tv" || item.mediaType === "anime") && (
              <a href="#details-episodes" className="details-jump-pill">
                Episodes
              </a>
            )}
            {item.cast && item.cast.length > 0 && (
              <a href="#details-cast" className="details-jump-pill">
                Top Cast
              </a>
            )}
            {similarItems.length > 0 && (
              <a href="#details-similar" className="details-jump-pill">
                More Like This
              </a>
            )}
          </nav>
        )}

        {showOttSection && (
          <section id="details-ott" className="ott-section" aria-label="Where to watch on original OTT platforms">
            <div className="ott-header">
              <div className="ott-title-group">
                <h2 className="ott-title">Where to Watch (OTT Platforms)</h2>
                <p className="ott-subtitle">
                  {item.mediaType === "anime"
                    ? "Official streaming platforms from AniList"
                    : "Streaming, rent & buy availability via TMDB / JustWatch"}
                </p>
              </div>

              {availableRegions.length > 0 && (
                <div className="ott-header-actions">
                  <label htmlFor="ott-region" className="text-muted" style={{ fontSize: "12px", textTransform: "uppercase", letterSpacing: "1px", fontWeight: 700 }}>
                    Region
                  </label>
                  <select
                    id="ott-region"
                    className="ott-region-select"
                    value={activeRegion}
                    onChange={(e) => setSelectedRegion(e.target.value)}
                  >
                    {availableRegions.map((code) => (
                      <option key={code} value={code}>
                        {getRegionDisplayName(code)} ({code})
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            {item.mediaType === "anime" && animeStreamingLinks.length > 0 && (
              <div className="ott-providers-grid">
                {animeStreamingLinks.map((link, idx) => (
                  <a
                    key={link.id ?? `${link.site}-${idx}`}
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="ott-provider-card"
                  >
                    <div className="ott-provider-logo">
                      {link.icon ? (
                        <Image
                          unoptimized
                          src={link.icon}
                          alt={link.site}
                          fill
                          sizes="36px"
                          style={{ objectFit: "cover" }}
                        />
                      ) : (
                        <span>{link.site.charAt(0)}</span>
                      )}
                    </div>
                    <div className="ott-provider-info">
                      <span className="ott-provider-name">{link.site}</span>
                      <span className="ott-provider-kind">Stream</span>
                    </div>
                    <ExternalLinkIcon size={14} className="ott-provider-ext" />
                  </a>
                ))}
              </div>
            )}

            {item.mediaType !== "anime" && tmdbProviders.length > 0 && (
              <div className="ott-providers-grid">
                {tmdbProviders.map((prov) => (
                  <a
                    key={`${prov.id}-${prov.kind}`}
                    href={prov.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="ott-provider-card"
                    title={
                      prov.isDirectHomepage
                        ? `Open directly on ${prov.name}`
                        : `Find on ${prov.name}`
                    }
                  >
                    <div className="ott-provider-logo">
                      {prov.logoPath ? (
                        <Image
                          src={tmdbImageUrl(prov.logoPath, "w92")}
                          alt={prov.name}
                          fill
                          sizes="36px"
                          style={{ objectFit: "cover" }}
                        />
                      ) : (
                        <span>{prov.name.charAt(0)}</span>
                      )}
                    </div>
                    <div className="ott-provider-info">
                      <span className="ott-provider-name">{prov.name}</span>
                      <span className="ott-provider-kind">
                        {prov.isDirectHomepage ? `${prov.kind} · Direct` : prov.kind}
                      </span>
                    </div>
                    <ExternalLinkIcon size={14} className="ott-provider-ext" />
                  </a>
                ))}
              </div>
            )}

            {item.mediaType !== "anime" && tmdbProviders.length === 0 && availableRegions.length > 0 && (
              <p className="ott-subtitle">
                No streaming, rent, or buy providers listed in {getRegionDisplayName(activeRegion)}. Try another region above.
              </p>
            )}

            {(activeRegionData?.link || item.homepage || animeInfoSite?.url || item.siteUrl) && (
              <div className="ott-footer-links">
                {activeRegionData?.link && (
                  <a
                    href={activeRegionData.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="ott-text-link"
                  >
                    <span>All Watch Options ({activeRegion})</span>
                    <ExternalLinkIcon size={13} />
                  </a>
                )}
                {(item.homepage || animeInfoSite?.url) && (
                  <a
                    href={item.homepage || animeInfoSite?.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="ott-text-link"
                  >
                    <span>Official Website</span>
                    <ExternalLinkIcon size={13} />
                  </a>
                )}
                {item.siteUrl && (
                  <a
                    href={item.siteUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="ott-text-link"
                  >
                    <span>View on AniList</span>
                    <ExternalLinkIcon size={13} />
                  </a>
                )}
              </div>
            )}
          </section>
        )}

        {(item.mediaType === "tv" || item.mediaType === "anime") && (
          <div id="details-episodes">
            <EpisodeList
              item={item}
              onPlayEpisode={(seasonNum, episodeNum, epTitle, epProg) =>
                launchPlayer(seasonNum, episodeNum, epTitle, epProg)
              }
            />
          </div>
        )}

        {item.cast && item.cast.length > 0 && (
          <section id="details-cast" className="cast-section" aria-label="Cast">
            <div className="row-heading">
              <h2>Top Cast</h2>
              <span className="row-count">
                {String(item.cast.length).padStart(2, "0")} CREDITS
              </span>
            </div>
            <div className="cast-strip">
              {item.cast.map((person) => {
                const profileUrl = person.profilePath
                  ? tmdbImageUrl(person.profilePath, "w185")
                  : "";
                return (
                  <div key={person.id} className="cast-card">
                    <div className="cast-avatar">
                      {profileUrl ? (
                        <Image
                          src={profileUrl}
                          alt={person.name}
                          fill
                          sizes="132px"
                          placeholder="blur"
                          blurDataURL={IMAGE_BLUR_DATA_URL}
                          style={{ objectFit: "cover" }}
                        />
                      ) : (
                        <UserIcon size={28} />
                      )}
                    </div>
                    <span className="cast-name">{person.name}</span>
                    {person.character && (
                      <span className="cast-character">{person.character}</span>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {similarItems.length > 0 && (
          <div id="details-similar" style={{ marginTop: "40px" }}>
            <ContentRow
              title="More Like This"
              items={similarItems.slice(0, 15)}
            />
          </div>
        )}
      </div>

      {/* Official Trailer Modal */}
      {trailerOpen && item.trailerKey && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={`${item.title} Trailer`}
          onClick={(e) => {
            if (e.target === e.currentTarget) setTrailerOpen(false);
          }}
        >
          <div className="trailer-dialog">
            <div className="trailer-header">
              <h3 className="trailer-title">{item.title} — Trailer</h3>
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <a
                  href={`https://www.youtube.com/watch?v=${encodeURIComponent(
                    item.trailerKey
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="player-icon-btn"
                  aria-label="Open in YouTube"
                  title="Open in YouTube"
                >
                  <ExternalLinkIcon size={15} />
                </a>
                <button
                  type="button"
                  className="player-icon-btn"
                  aria-label="Close trailer"
                  onClick={() => setTrailerOpen(false)}
                >
                  <CloseIcon size={16} />
                </button>
              </div>
            </div>
            <div className="trailer-frame-wrap">
              <iframe
                src={`https://www.youtube.com/embed/${encodeURIComponent(
                  item.trailerKey
                )}?autoplay=1&rel=0`}
                title={`${item.title} Official Trailer`}
                allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                allowFullScreen
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
