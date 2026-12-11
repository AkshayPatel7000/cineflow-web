"use client";

import React, { useEffect, useRef } from "react";

interface InfiniteScrollSentinelProps {
  hasMore: boolean;
  loadingMore: boolean;
  error?: string | null;
  itemCount: number;
  onLoadMore: () => void;
}

export function InfiniteScrollSentinel({
  hasMore,
  loadingMore,
  error,
  itemCount,
  onLoadMore,
}: InfiniteScrollSentinelProps) {
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const onLoadMoreRef = useRef(onLoadMore);

  useEffect(() => {
    onLoadMoreRef.current = onLoadMore;
  }, [onLoadMore]);

  useEffect(() => {
    const el = sentinelRef.current;
    if (!el || !hasMore || loadingMore || error) return;
    if (typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            onLoadMoreRef.current();
            break;
          }
        }
      },
      { rootMargin: "420px 0px" }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [hasMore, loadingMore, error, itemCount]);

  if (!itemCount) return null;

  return (
    <div ref={sentinelRef} className="infinite-scroll-status">
      {loadingMore && (
        <div className="skeleton-load-more" role="status" aria-label="Loading more">
          <span className="sr-only">Loading more…</span>
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="skeleton-card">
              <div className="skeleton-box skeleton-poster" />
              <div className="skeleton-box skeleton-line skeleton-line-lg" />
            </div>
          ))}
        </div>
      )}

      {error && !loadingMore && (
        <div className="infinite-error-row" role="alert">
          <span>{error}</span>
          <button
            type="button"
            className="secondary-button"
            onClick={() => onLoadMoreRef.current()}
          >
            Retry
          </button>
        </div>
      )}

      {!hasMore && !loadingMore && !error && (
        <span className="infinite-end-label">You&apos;ve reached the end</span>
      )}
    </div>
  );
}
