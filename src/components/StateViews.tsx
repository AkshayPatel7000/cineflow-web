import React from "react";

export function LoadingState({ message = "Preparing your cinema…" }: { message?: string }) {
  return (
    <div className="loading-state" role="status">
      <div className="spinner" aria-hidden="true" />
      <p>{message}</p>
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
