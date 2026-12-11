import React from "react";
import { APP_VERSION } from "@/lib/config";

export function Footer() {
  return (
    <footer className="app-footer">
      <span>
        PERSONAL MEDIA DISCOVERY ·{" "}
        <strong className="footer-version">v{APP_VERSION}</strong>
      </span>
      <span>Metadata &amp; artwork: TMDB / AniList</span>
    </footer>
  );
}
