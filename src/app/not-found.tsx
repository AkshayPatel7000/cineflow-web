import React from "react";
import Link from "next/link";

export default function NotFoundPage() {
  return (
    <div className="screen-container">
      <div className="empty-state">
        <p className="eyebrow">404</p>
        <h3>Page not found</h3>
        <p>
          The movie, series, or page you&apos;re looking for could not be found.
        </p>
        <div className="player-error-actions">
          <Link href="/" className="primary-button">
            Back to Home
          </Link>
          <Link href="/search" className="secondary-button">
            Search Catalogue
          </Link>
        </div>
      </div>
    </div>
  );
}
