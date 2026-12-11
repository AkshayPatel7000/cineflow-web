"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useCineFlow } from "@/components/CineFlowProvider";
import { MovieCard } from "@/components/MovieCard";
import { EmptyState, ErrorState, LoadingState } from "@/components/StateViews";
import { formatTime, normalizeItem } from "@/lib/format";
import { clearHistory, getHistory } from "@/lib/history";
import type { HistoryRecord, MediaItem, WatchlistRecord } from "@/lib/types";
import { getAllWatchlist } from "@/lib/watchlist";

type LibraryTab = "watchlist" | "history";

export function WatchlistClient() {
  const { openConfirm, showToast } = useCineFlow();
  const [activeTab, setActiveTab] = useState<LibraryTab>("watchlist");
  const [watchlistItems, setWatchlistItems] = useState<WatchlistRecord[]>([]);
  const [historyItems, setHistoryItems] = useState<HistoryRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadLibrary = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      if (activeTab === "watchlist") {
        const items = await getAllWatchlist();
        setWatchlistItems(items);
      } else {
        const items = await getHistory(50);
        setHistoryItems(items);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load library.");
    } finally {
      setLoading(false);
    }
  }, [activeTab]);

  useEffect(() => {
    Promise.resolve().then(() => loadLibrary());
  }, [loadLibrary]);

  const handleClearHistory = () => {
    openConfirm({
      title: "Clear Watch History",
      body: "Remove all watch history and episode resume positions?",
      confirmText: "Clear History",
      onConfirm: async () => {
        await clearHistory();
        showToast("Watch history cleared.");
        await loadLibrary();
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
        <ErrorState message={error} onRetry={loadLibrary} />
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
