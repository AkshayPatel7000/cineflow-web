"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import { getStillUrl, IMAGE_BLUR_DATA_URL } from "@/lib/api/image";
import { getTvSeason } from "@/lib/api/tmdb";
import { formatTime } from "@/lib/format";
import { getShowEpisodesProgress } from "@/lib/history";
import type { EpisodeData, EpisodeProgressRecord, MediaItem } from "@/lib/types";
import { getViewCache, setViewCache } from "@/lib/view-cache";
import { EmptyState, ErrorState, LoadingState } from "./StateViews";

interface EpisodeListProps {
  item: MediaItem;
  onPlayEpisode: (
    seasonNum: number,
    episodeNum: number,
    epTitle: string,
    epProg: EpisodeProgressRecord | null
  ) => void;
}

function getStatusText(epProgress: EpisodeProgressRecord | null): string {
  if (!epProgress) return "";
  if (epProgress.completed) return "✓ Watched";
  if (epProgress.currentTime > 0) {
    return `Resume ${formatTime(epProgress.currentTime)}`;
  }
  return "";
}

export function EpisodeList({ item, onPlayEpisode }: EpisodeListProps) {
  const source = item.source || (item.mediaType === "anime" ? "anilist" : "tmdb");
  const rawSeasons = (item.seasons || (item.raw?.seasons as MediaItem["seasons"]) || []).filter(
    (s) => s && s.season_number >= 0
  );
  const defaultSeason =
    rawSeasons.find((s) => s.season_number === 1)?.season_number ??
    rawSeasons[0]?.season_number ??
    1;

  const initialEpKey = `ep:${item.contentId}:${defaultSeason}`;
  const initialEpisodes = item.mediaType === "tv" ? getViewCache<EpisodeData[]>(initialEpKey) : null;

  const [activeSeason, setActiveSeason] = useState<number>(defaultSeason);
  const [progressMap, setProgressMap] = useState<Record<string, EpisodeProgressRecord>>({});
  const [episodes, setEpisodes] = useState<EpisodeData[]>(() => initialEpisodes || []);
  const [loading, setLoading] = useState<boolean>(item.mediaType === "tv" && !initialEpisodes);
  const [error, setError] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    let active = true;
    getShowEpisodesProgress(source, item.contentId)
      .then((map) => {
        if (active) setProgressMap(map);
      })
      .catch(() => {
        if (active) setProgressMap({});
      });
    return () => {
      active = false;
    };
  }, [source, item.contentId, reloadTick]);

  useEffect(() => {
    if (item.mediaType !== "tv") return;
    let active = true;
    const epKey = `ep:${item.contentId}:${activeSeason}`;
    const cachedEps = getViewCache<EpisodeData[]>(epKey);

    Promise.resolve().then(() => {
      if (!active) return;
      if (cachedEps) {
        setEpisodes(cachedEps);
        setLoading(false);
        setError(null);
      } else {
        setLoading(true);
        setError(null);
      }
    });

    if (cachedEps && reloadTick === 0) {
      return () => {
        active = false;
      };
    }

    getTvSeason(item.contentId, activeSeason)
      .then((data) => {
        if (!active) return;
        const list = data?.episodes || [];
        setViewCache(epKey, list);
        setEpisodes(list);
        setLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        if (!cachedEps) {
          setError(err instanceof Error ? err.message : "Could not load season episodes.");
        }
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [item.mediaType, item.contentId, activeSeason, reloadTick]);

  const renderEpisodeCard = (
    epData: EpisodeData,
    seasonNum: number,
    epProg: EpisodeProgressRecord | null
  ) => {
    const stillUrl = epData.still_path
      ? getStillUrl(epData.still_path, "w300")
      : epData.thumbnail || "";

    let progressPct = 0;
    if (epProg?.completed) {
      progressPct = 100;
    } else if (epProg && epProg.duration > 0) {
      progressPct = Math.min(
        100,
        Math.round((epProg.currentTime / epProg.duration) * 100)
      );
    }

    const statusText = getStatusText(epProg);
    const epLabel = `${
      epData.season_number != null ? `S${epData.season_number} ` : ""
    }E${epData.episode_number}`;

    return (
      <button
        key={`${seasonNum}:${epData.episode_number}`}
        type="button"
        className="episode-card"
        onClick={() =>
          onPlayEpisode(
            seasonNum,
            epData.episode_number,
            epData.name || `Episode ${epData.episode_number}`,
            epProg
          )
        }
      >
        <div className="episode-thumb">
          {stillUrl ? (
            <Image
              src={stillUrl}
              alt={epData.name || `Episode ${epData.episode_number}`}
              fill
              sizes="180px"
              placeholder="blur"
              blurDataURL={IMAGE_BLUR_DATA_URL}
              style={{ objectFit: "cover" }}
            />
          ) : (
            <div
              className="poster-placeholder"
              style={{ aspectRatio: "16 / 9", fontSize: "20px" }}
            >
              E{epData.episode_number}
            </div>
          )}
          {progressPct > 0 && (
            <div className="poster-progress-track">
              <div
                className="poster-progress-bar"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          )}
        </div>

        <div className="episode-body">
          <div className="episode-heading">
            <span className="episode-number">{epLabel}</span>
            {statusText && <span className="episode-status">{statusText}</span>}
          </div>
          <h4 className="episode-title">
            {epData.name || `Episode ${epData.episode_number}`}
          </h4>
          <p className="episode-synopsis">
            {epData.overview || "No synopsis available."}
          </p>
        </div>
      </button>
    );
  };

  if (item.mediaType === "anime") {
    const total = Math.min(Number(item.episodes) || 12, 100);
    const animeEpisodes: EpisodeData[] = Array.from({ length: total }, (_, idx) => {
      const epNum = idx + 1;
      return {
        episode_number: epNum,
        name: `Episode ${epNum}`,
        overview: `${item.title} — Episode ${epNum}`,
        thumbnail: item.backdropUrl || item.posterUrl || "",
      };
    });

    return (
      <div className="episode-section">
        <h3 className="episode-section-heading">Episodes</h3>
        <div className="episode-list">
          {animeEpisodes.map((ep) =>
            renderEpisodeCard(ep, 1, progressMap[`s1:e${ep.episode_number}`] || null)
          )}
        </div>
      </div>
    );
  }

  if (!rawSeasons.length) {
    return (
      <div className="episode-section">
        <EmptyState title="No seasons available" />
      </div>
    );
  }

  return (
    <div className="episode-section">
      <div className="season-tabs">
        {rawSeasons.map((s) => (
          <button
            key={s.season_number}
            type="button"
            className={`chip-button${s.season_number === activeSeason ? " is-selected" : ""}`}
            onClick={() => setActiveSeason(s.season_number)}
          >
            {s.name || `Season ${s.season_number}`}
          </button>
        ))}
      </div>

      {loading ? (
        <LoadingState message="Loading episodes…" />
      ) : error ? (
        <ErrorState
          message={error}
          onRetry={() => setReloadTick((t) => t + 1)}
        />
      ) : !episodes.length ? (
        <EmptyState
          title="No episodes available"
          subtitle="This season has no listed episodes."
        />
      ) : (
        <div className="episode-list">
          {episodes.map((ep) =>
            renderEpisodeCard(
              ep,
              activeSeason,
              progressMap[`s${activeSeason}:e${ep.episode_number}`] || null
            )
          )}
        </div>
      )}
    </div>
  );
}
