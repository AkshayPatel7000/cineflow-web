"use client";

import React, { useEffect } from "react";
import Link from "next/link";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("CineFlow runtime error:", error);
  }, [error]);

  return (
    <div className="screen-container">
      <div className="error-state" role="alert">
        <p className="eyebrow">Something Went Wrong</p>
        <h3>We hit an unexpected issue</h3>
        <p>{error.message || "Unable to render this view right now."}</p>
        <div className="player-error-actions">
          <button type="button" className="primary-button" onClick={reset}>
            Try Again
          </button>
          <Link href="/" className="secondary-button">
            Back to Home
          </Link>
        </div>
      </div>
    </div>
  );
}
