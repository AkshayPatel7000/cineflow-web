"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useCineFlow } from "@/components/CineFlowProvider";
import { MovieCard } from "@/components/MovieCard";
import { EmptyState, ErrorState, LoadingState } from "@/components/StateViews";
import { formatTime, normalizeItem } from "@/lib/format";
import { clearHistory, getHistory } from "@/lib/history";
import type { HistoryRecord, MediaItem, WatchlistRecord } from "@/lib/types";
import { getViewCache, setViewCache } from "@/lib/view-cache";
import { getAllWatchlist } from "@/lib/watchlist";

type LibraryTab = "watchlist" | "history";

interface LibrarySnap {
  activeTab: LibraryTab;
  watchlistItems: WatchlistRecord[];
  historyItems: HistoryRecord[];
}

export function WatchlistClient() {
  const { openConfirm, showToast } = useCineFlow();
  const initialSnap = getViewCache<LibrarySnap>("watchlist:snap");

  const [activeTab, setActiveTab] = useState<LibraryTab>(
    () => initialSnap?.activeTab || "watchlist"
  );
  const [watchlistItems, setWatchlistItems] = useState<WatchlistRecord[]>(
    () => initialSnap?.watchlistItems || []
  );
  const [historyItems, setHistoryItems] = useState<HistoryRecord[]>(
    () => initialSnap?.historyItems || []
  );
  const [loading, setLoading] = useState(!initialSnap);
  const [error, setError] = useState<string | null>(null);

  const loadLibrary = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError(null);
    try {
      const [wl, hist] = await Promise.all([getAllWatchlist(), getHistory(50)]);
      setWatchlistItems(wl);
      setHistoryItems(hist);
      setViewCache<LibrarySnap>("watchlist:snap", {
        activeTab,
        watchlistItems: wl,
        historyItems: hist,
      });
    } catch (err) {
      if (!silent) {
        setError(err instanceof Error ? err.message : "Failed to load library.");
      }
    } finally {
      setLoading(false);
    }
  }, [activeTab]);

  useEffect(() => {
    const hadSnap = Boolean(getViewCache<LibrarySnap>("watchlist:snap"));
    Promise.resolve().then(() => loadLibrary(hadSnap));
  }, [loadLibrary]);

  useEffect(() => {
    if (loading) return;
    setViewCache<LibrarySnap>("watchlist:snap", {
      activeTab,
      watchlistItems,
      historyItems,
    });
  }, [loading, activeTab, watchlistItems, historyItems]);

  const handleClearHistory = () => {
    openConfirm({
      title: "Clear Watch History",
      body: "Remove all watch history and episode resume positions?",
      confirmText: "Clear History",
      onConfirm: async () => {
        await clearHistory();
        showToast("Watch history cleared.");
        await loadLibrary(false);
      },
    });
  };

  return (
    <div className="screen-container">
      <div className="screen-header">
        <h1 className="screen-title">My List</h1>
        {activeTab === "history" && (
          <button
            type="button"
            className="secondary-button"
            onClick={handleClearHistory}
          >
            Clear History
          </button>
        )}
      </div>

      <div className="library-tabs">
        <button
          type="button"
          className={`chip-button${activeTab === "watchlist" ? " is-selected" : ""}`}
          onClick={() => setActiveTab("watchlist")}
        >
          Watchlist
        </button>
        <button
          type="button"
          className={`chip-button${activeTab === "history" ? " is-selected" : ""}`}
          onClick={() => setActiveTab("history")}
        >
          Watch History
        </button>
      </div>

      {loading ? (
        <LoadingState message="Loading library…" />
      ) : error ? (
        <ErrorState message={error} onRetry={() => loadLibrary(false)} />
      ) : activeTab === "watchlist" ? (
        !watchlistItems.length ? (
          <EmptyState
            title="Your Watchlist is empty"
            subtitle='Open any title and select "+ My List" to save it here.'
          />
        ) : (
          <div className="poster-grid">
            {watchlistItems.map((it) => {
              const norm: MediaItem = normalizeItem(it);
              return <MovieCard key={it.id} item={norm} />;
            })}
          </div>
        )
      ) : !historyItems.length ? (
        <EmptyState
          title="No Watch History yet"
          subtitle="Titles you play will appear here."
        />
      ) : (
        <div className="poster-grid">
          {historyItems.map((it) => {
            const norm: MediaItem = normalizeItem(it);
            const parts: string[] = [];
            if (it.season && it.episode) {
              parts.push(`S${it.season} E${it.episode}`);
            }
            if (it.currentTime > 1 && !it.completed) {
              parts.push(`Resume ${formatTime(it.currentTime)}`);
            } else if (it.completed) {
              parts.push("Watched");
            }
            return (
              <MovieCard
                key={it.id}
                item={norm}
                progress={it.progress}
                subtitle={parts.length ? parts.join(" · ") : undefined}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}
