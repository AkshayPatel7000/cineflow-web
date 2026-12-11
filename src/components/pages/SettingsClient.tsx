"use client";

import React, { useEffect, useState } from "react";
import { useCineFlow } from "@/components/CineFlowProvider";
import { clearAllCache } from "@/lib/cache";
import { APP_VERSION } from "@/lib/config";
import { formatBytes } from "@/lib/format";
import { clearHistory } from "@/lib/history";
import { estimateStorageUsage } from "@/lib/storage";
import type { SubtitleSize, ThemeMode } from "@/lib/types";
import { clearViewCache } from "@/lib/view-cache";
import { clearWatchlist } from "@/lib/watchlist";

const THEMES: ThemeMode[] = ["cinematic", "amoled", "slate"];
const SUBTITLE_SIZES: SubtitleSize[] = ["small", "medium", "large"];

function nextOption<T>(list: T[], current: T): T {
  const idx = list.indexOf(current);
  return list[(idx + 1) % list.length];
}

function formatLabel(val: string): string {
  return val.charAt(0).toUpperCase() + val.slice(1);
}

export function SettingsClient() {
  const { settings, updateSettings, openConfirm, showToast } = useCineFlow();
  const [usageText, setUsageText] = useState("Local IndexedDB / localStorage");

  useEffect(() => {
    estimateStorageUsage().then((usage) => {
      if (usage.supported) {
        setUsageText(
          `${formatBytes(usage.usage)} used of ${formatBytes(usage.quota)}`
        );
      }
    });
  }, []);

  const handleCycleTheme = async () => {
    const next = nextOption(THEMES, settings.theme || "cinematic");
    const updated = await updateSettings({ theme: next });
    showToast(`Theme: ${formatLabel(updated.theme)}`);
  };

  const handleToggleAutoplay = async () => {
    const updated = await updateSettings({ autoplay: !settings.autoplay });
    showToast(`Autoplay ${updated.autoplay ? "enabled" : "disabled"}`);
  };

  const handleCycleSubtitles = async () => {
    const next = nextOption(SUBTITLE_SIZES, settings.subtitleSize || "medium");
    const updated = await updateSettings({ subtitleSize: next });
    showToast(`Subtitle size: ${formatLabel(updated.subtitleSize)}`);
  };

  const handleToggleAnimations = async () => {
    const nextEnabled = settings.animationEnabled === false;
    await updateSettings({ animationEnabled: nextEnabled });
  };

  return (
    <div className="screen-container">
      <div className="screen-header">
        <h1 className="screen-title">Settings</h1>
        <span className="version-pill" aria-label={`App version ${APP_VERSION}`}>
          v{APP_VERSION}
        </span>
      </div>

      <div className="settings-layout">
        <section className="settings-card">
          <h3>Appearance &amp; Playback</h3>

          <div className="setting-row">
            <div className="setting-label">
              <strong>Theme</strong>
              <span>Choose interface palette</span>
            </div>
            <button
              type="button"
              className="setting-control"
              onClick={handleCycleTheme}
            >
              {formatLabel(settings.theme || "cinematic")}
            </button>
          </div>

          <div className="setting-row">
            <div className="setting-label">
              <strong>Autoplay</strong>
              <span>Start playback automatically when supported</span>
            </div>
            <button
              type="button"
              className="setting-control"
              onClick={handleToggleAutoplay}
            >
              {settings.autoplay ? "On" : "Off"}
            </button>
          </div>

          <div className="setting-row">
            <div className="setting-label">
              <strong>Subtitle Size</strong>
              <span>Preferred caption scale</span>
            </div>
            <button
              type="button"
              className="setting-control"
              onClick={handleCycleSubtitles}
            >
              {formatLabel(settings.subtitleSize || "medium")}
            </button>
          </div>

          <div className="setting-row">
            <div className="setting-label">
              <strong>Animations</strong>
              <span>Reduce motion across transitions and cards</span>
            </div>
            <button
              type="button"
              className="setting-control"
              onClick={handleToggleAnimations}
            >
              {settings.animationEnabled !== false ? "Enabled" : "Reduced"}
            </button>
          </div>
        </section>

        <section className="settings-card">
          <h3>Storage, Cache &amp; App</h3>

          <div className="setting-row">
            <div className="setting-label">
              <strong>App Version</strong>
              <span>CineFlow Web · Current release</span>
            </div>
            <span className="version-pill">v{APP_VERSION}</span>
          </div>

          <div className="setting-row">
            <div className="setting-label">
              <strong>Storage Usage</strong>
              <span>{usageText}</span>
            </div>
          </div>

          <div className="setting-row">
            <div className="setting-label">
              <strong>Metadata Cache</strong>
              <span>Clear cached TMDB &amp; AniList responses</span>
            </div>
            <button
              type="button"
              className="secondary-button"
              onClick={() =>
                openConfirm({
                  title: "Clear Metadata Cache",
                  body: "Clear all cached movie, TV, and anime metadata?",
                  confirmText: "Clear Cache",
                  onConfirm: async () => {
                    await clearAllCache();
                    clearViewCache();
                    showToast("Metadata cache cleared.");
                  },
                })
              }
            >
              Clear Cache
            </button>
          </div>

          <div className="setting-row">
            <div className="setting-label">
              <strong>Watch History</strong>
              <span>Remove resume positions and watched episodes</span>
            </div>
            <button
              type="button"
              className="secondary-button"
              onClick={() =>
                openConfirm({
                  title: "Clear Watch History",
                  body: "Remove all watch history and episode progress?",
                  confirmText: "Clear History",
                  onConfirm: async () => {
                    await clearHistory();
                    showToast("Watch history cleared.");
                  },
                })
              }
            >
              Clear History
            </button>
          </div>

          <div className="setting-row">
            <div className="setting-label">
              <strong>My Watchlist</strong>
              <span>Remove all saved titles from My List</span>
            </div>
            <button
              type="button"
              className="secondary-button"
              onClick={() =>
                openConfirm({
                  title: "Clear My List",
                  body: "Remove all titles from your Watchlist?",
                  confirmText: "Clear Watchlist",
                  onConfirm: async () => {
                    await clearWatchlist();
                    showToast("Watchlist cleared.");
                  },
                })
              }
            >
              Clear Watchlist
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
