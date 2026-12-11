import React from "react";

interface LoadingStateProps {
  message?: string;
  variant?: "grid" | "details";
}

export function LoadingState({
  message = "Preparing your cinema…",
  variant = "grid",
}: LoadingStateProps) {
  if (variant === "details") {
    return (
      <div className="skeleton-details-wrap" role="status" aria-label={message}>
        <span className="sr-only">{message}</span>
        <div className="skeleton-details-hero">
          <div className="skeleton-box skeleton-details-poster" />
          <div className="skeleton-details-info">
            <div className="skeleton-box skeleton-line skeleton-line-xs" />
            <div className="skeleton-box skeleton-line skeleton-line-title" />
            <div className="skeleton-box skeleton-line skeleton-line-md" />
            <div className="skeleton-details-actions">
              <div className="skeleton-box skeleton-btn" />
              <div className="skeleton-box skeleton-btn" />
              <div className="skeleton-box skeleton-btn-sm" />
            </div>
            <div className="skeleton-box skeleton-line skeleton-line-full" />
            <div className="skeleton-box skeleton-line skeleton-line-full" />
            <div className="skeleton-box skeleton-line skeleton-line-lg" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="skeleton-screen" role="status" aria-label={message}>
      <span className="sr-only">{message}</span>
      <div className="skeleton-grid">
        {Array.from({ length: 12 }).map((_, i) => (
          <div key={i} className="skeleton-card">
            <div className="skeleton-box skeleton-poster" />
            <div className="skeleton-box skeleton-line skeleton-line-lg" />
            <div className="skeleton-box skeleton-line skeleton-line-sm" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function EmptyState({
  title = "Nothing here yet",
  subtitle,
}: {
  title?: string;
  subtitle?: string;
}) {
  return (
    <div className="empty-state">
      <h3>{title}</h3>
      {subtitle && <p>{subtitle}</p>}
    </div>
  );
}

export function ErrorState({
  message = "Something went wrong.",
  onRetry,
  retryLabel = "Retry",
}: {
  message?: string;
  onRetry?: () => void;
  retryLabel?: string;
}) {
  return (
    <div className="error-state" role="alert">
      <p>{message}</p>
      {onRetry && (
        <button type="button" className="secondary-button" onClick={onRetry}>
          {retryLabel}
        </button>
      )}
    </div>
  );
}
