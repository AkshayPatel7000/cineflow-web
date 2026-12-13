"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { pruneExpiredCache, syncVersionedCache } from "@/lib/cache";
import { APP_VERSION } from "@/lib/config";
import { markWatched, saveProgress } from "@/lib/history";
import { trackEvent } from "./GoogleAnalytics";
import { isOnline, onStatusChange } from "@/lib/network";
import { DEFAULT_SETTINGS, getSettings, saveSettings } from "@/lib/storage";
import type { MediaItem, MediaSource, MediaType, PlayOptions, UserSettings } from "@/lib/types";
import { buildVidlyUrl, getVidlyOrigin } from "@/lib/vidly";

interface ConfirmOptions {
  title: string;
  body: string;
  confirmText?: string;
  cancelText?: string;
  onConfirm: () => void | Promise<void>;
}

interface PlayerState {
  open: boolean;
  item: MediaItem | null;
  opts: PlayOptions;
  embedUrl: string;
  loading: boolean;
  error: string | null;
}

interface CineFlowContextValue {
  settings: UserSettings;
  updateSettings: (partial: Partial<UserSettings>) => Promise<UserSettings>;
  online: boolean;
  showToast: (message: string, durationMs?: number) => void;
  openConfirm: (options: ConfirmOptions) => void;
  openPlayer: (item: MediaItem, opts?: PlayOptions) => void;
  closePlayer: () => void;
}

const CineFlowContext = createContext<CineFlowContextValue | null>(null);

export function useCineFlow(): CineFlowContextValue {
  const ctx = useContext(CineFlowContext);
  if (!ctx) {
    throw new Error("useCineFlow must be used inside CineFlowProvider");
  }
  return ctx;
}

const PLAYER_FUNNY_QUIPS = [
  "Popping the popcorn… don't eat it all before the intro.",
  "Bribing the hamsters to spin the stream faster…",
  "Negotiating with the buffering gods…",
  "Shushing the people talking in the front row…",
  "Untangling HDMI cables in the cloud…",
  "Polishing the pixels to 4K shine…",
  "Warming up the projector bulb…",
  "Asking the server nicely to hurry up…",
  "Hiding spoilers from your peripheral vision…",
  "Convincing the ads to stay outside…",
];

function applySettingsToDom(next: UserSettings) {
  if (typeof document === "undefined") return;
  const body = document.body;
  if (!body) return;
  body.dataset.theme = next.theme || "cinematic";
  const disableAnim = next.animationEnabled === false;
  body.classList.toggle("reduce-motion", disableAnim);
  body.classList.toggle("no-animations", disableAnim);
}

function formatSubtitle(item: MediaItem | null, opts: PlayOptions): string {
  const parts: string[] = [];
  const mediaType = opts.mediaType || item?.mediaType || item?.media_type || "movie";
  if (mediaType === "tv") {
    const s = opts.season ?? 1;
    const e = opts.episode ?? 1;
    parts.push(`Season ${s} · Episode ${e}`);
  } else if (mediaType === "anime") {
    const ep = opts.episode ?? 1;
    parts.push(`Anime · Episode ${ep}`);
  } else {
    parts.push("Movie");
  }
  if (opts.episodeTitle) {
    parts.push(opts.episodeTitle);
  }
  return parts.join(" — ");
}

export function CineFlowProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<UserSettings>(DEFAULT_SETTINGS);
  const [online, setOnline] = useState<boolean>(true);
  const [toastMsg, setToastMsg] = useState<string>("");
  const [toastVisible, setToastVisible] = useState<boolean>(false);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [confirmState, setConfirmState] = useState<ConfirmOptions | null>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);

  const [player, setPlayer] = useState<PlayerState>({
    open: false,
    item: null,
    opts: {},
    embedUrl: "",
    loading: false,
    error: null,
  });
  const [iframeKey, setIframeKey] = useState(0);
  const [quipIndex, setQuipIndex] = useState(0);
  const [autoRetrySec, setAutoRetrySec] = useState<number | null>(null);
  const autoRetryCountRef = useRef(0);
  const loadTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const playerRef = useRef(player);

  useEffect(() => {
    playerRef.current = player;
  }, [player]);

  useEffect(() => {
    if (!player.open || !player.loading || player.error) return;
    const startIdx = Math.floor(Math.random() * PLAYER_FUNNY_QUIPS.length);
    Promise.resolve().then(() => setQuipIndex(startIdx));
    const timer = setInterval(() => {
      setQuipIndex((prev) => (prev + 1) % PLAYER_FUNNY_QUIPS.length);
    }, 4500);
    return () => clearInterval(timer);
  }, [player.open, player.loading, player.error]);

  const showToast = useCallback((message: string, durationMs = 3200) => {
    setToastMsg(message);
    setToastVisible(true);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setToastVisible(false);
    }, durationMs);
  }, []);

  useEffect(() => {
    let active = true;
    getSettings().then((loaded) => {
      if (!active) return;
      setSettings(loaded);
      applySettingsToDom(loaded);
    });
    syncVersionedCache(APP_VERSION)
      .then(() => pruneExpiredCache())
      .catch(() => { });

    // Sync initial online state asynchronously
    Promise.resolve().then(() => {
      if (active) setOnline(isOnline());
    });

    const unsub = onStatusChange((nextOnline) => {
      setOnline(nextOnline);
      showToast(
        nextOnline
          ? "Connection restored."
          : "Offline mode: showing cached catalogue."
      );
    });

    return () => {
      active = false;
      unsub();
    };
  }, [showToast]);

  const updateSettings = useCallback(async (partial: Partial<UserSettings>) => {
    const next = await saveSettings(partial);
    setSettings(next);
    applySettingsToDom(next);
    return next;
  }, []);

  const clearLoadTimer = useCallback(() => {
    if (loadTimerRef.current) {
      clearTimeout(loadTimerRef.current);
      loadTimerRef.current = null;
    }
  }, []);

  const closePlayer = useCallback(() => {
    clearLoadTimer();
    autoRetryCountRef.current = 0;
    setAutoRetrySec(null);
    const current = playerRef.current;
    if (!current.open) return;

    setPlayer({
      open: false,
      item: null,
      opts: {},
      embedUrl: "",
      loading: false,
      error: null,
    });

    if (typeof current.opts.onClose === "function") {
      try {
        current.opts.onClose();
      } catch {
        // ignore callback errors
      }
    }
  }, [clearLoadTimer]);

  const openPlayer = useCallback(
    (item: MediaItem, opts: PlayOptions = {}) => {
      clearLoadTimer();

      if (!isOnline()) {
        setPlayer({
          open: true,
          item,
          opts,
          embedUrl: "",
          loading: false,
          error: "You appear to be offline. Connect to the internet to stream video.",
        });
        return;
      }

      let embedUrl = "";
      try {
        embedUrl = buildVidlyUrl(item, {
          ...opts,
          defaultAutoplay: settings.autoplay,
        });
      } catch (err) {
        setPlayer({
          open: true,
          item,
          opts,
          embedUrl: "",
          loading: false,
          error:
            err instanceof Error ? err.message : "Playback route is not configured.",
        });
        return;
      }

      const mediaType =
        opts.mediaType ||
        item.mediaType ||
        item.media_type ||
        (item.source === "anilist" ? "anime" : "movie");
      const source: MediaSource =
        item.source || (mediaType === "anime" ? "anilist" : "tmdb");
      const contentId = item.externalId ?? item.contentId ?? item.id;
      const isEpisodic = mediaType === "tv" || mediaType === "anime";

      trackEvent("play_media", {
        media_type: mediaType,
        source,
        content_id: contentId != null ? String(contentId) : "",
        title: item.title || item.name || "Untitled",
        mode: opts.mode || "embed",
      });

      if (contentId != null) {
        saveProgress({
          source,
          contentId,
          mediaType,
          title: item.title || item.name || "Untitled",
          posterPath: item.posterPath || item.poster_path || item.posterUrl || "",
          backdropPath:
            item.backdropPath || item.backdrop_path || item.backdropUrl || "",
          season: isEpisodic && opts.season != null ? Number(opts.season) : null,
          episode: isEpisodic && opts.episode != null ? Number(opts.episode) : null,
          currentTime: opts.startTime && opts.startTime > 0 ? Number(opts.startTime) : 1,
          duration: 0,
        }).catch(() => { });
      }

      if (opts.mode === "new-tab") {
        const popup = window.open(embedUrl, "_blank");
        if (popup) {
          try {
            popup.opener = null;
          } catch {
            // ignore cross-origin opener errors
          }
          setPlayer({
            open: false,
            item: null,
            opts: {},
            embedUrl: "",
            loading: false,
            error: null,
          });
          showToast("Opened player in new tab");
          if (typeof opts.onClose === "function") {
            try {
              opts.onClose();
            } catch {
              // ignore callback errors
            }
          }
          return;
        }

        setPlayer({
          open: true,
          item,
          opts,
          embedUrl,
          loading: false,
          error: "Your browser blocked opening a new tab. Tap Open in New Tab below to play.",
        });
        return;
      }

      setIframeKey((k) => k + 1);
      setPlayer({
        open: true,
        item,
        opts,
        embedUrl,
        loading: true,
        error: null,
      });

      loadTimerRef.current = setTimeout(() => {
        setPlayer((prev) =>
          prev.open && prev.loading
            ? {
              ...prev,
              loading: false,
              error: "Player took too long to respond. Please retry or open in a new tab.",
            }
            : prev
        );
      }, 40000);
    },
    [clearLoadTimer, settings.autoplay, showToast]
  );

  const retryPlayer = useCallback(
    (isAuto = false) => {
      if (!isAuto) {
        autoRetryCountRef.current = 0;
      }
      setAutoRetrySec(null);
      const current = playerRef.current;
      if (current.item) {
        openPlayer(current.item, current.opts);
      }
    },
    [openPlayer]
  );

  useEffect(() => {
    const canAutoRetry =
      player.open &&
      Boolean(player.error) &&
      Boolean(player.embedUrl) &&
      player.opts.mode !== "new-tab" &&
      online &&
      autoRetryCountRef.current < 2;

    if (!canAutoRetry) {
      Promise.resolve().then(() => setAutoRetrySec(null));
      return;
    }

    let remaining = 5;
    Promise.resolve().then(() => setAutoRetrySec(remaining));

    const timer = setInterval(() => {
      remaining -= 1;
      if (remaining <= 0) {
        clearInterval(timer);
        setAutoRetrySec(null);
        autoRetryCountRef.current += 1;
        retryPlayer(true);
      } else {
        setAutoRetrySec(remaining);
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [player.open, player.error, player.embedUrl, player.opts.mode, online, retryPlayer]);

  // Listen to Vidly postMessage playback progress events
  useEffect(() => {
    const allowedOrigin = getVidlyOrigin();

    function handleMessage(event: MessageEvent) {
      if (!event || event.origin !== allowedOrigin) return;
      const msg = event.data;
      if (!msg || typeof msg !== "object") return;

      const current = playerRef.current;
      const ctxItem = current.item;
      const data = msg.data || msg;

      const source: MediaSource = data.source || ctxItem?.source || "tmdb";
      const contentId =
        data.tmdbId || data.contentId || data.id || ctxItem?.externalId || ctxItem?.id;
      const mediaType: MediaType =
        data.mediaType || ctxItem?.mediaType || ctxItem?.media_type || "movie";
      const season =
        data.season != null ? Number(data.season) : current.opts.season ?? null;
      const episode =
        data.episode != null ? Number(data.episode) : current.opts.episode ?? null;
      const title = data.title || ctxItem?.title || "Untitled";
      const posterPath =
        ctxItem?.posterPath || ctxItem?.poster_path || ctxItem?.posterUrl || "";
      const backdropPath =
        ctxItem?.backdropPath || ctxItem?.backdrop_path || ctxItem?.backdropUrl || "";

      if (!contentId) return;

      if (msg.type === "VIDLY_PLAYER_EVENT") {
        const eventName = data.event;
        if (!["play", "pause", "timeupdate", "ended"].includes(eventName)) return;
        const currentTime = Math.max(0, Number(data.currentTime) || 0);
        const duration = Math.max(0, Number(data.duration) || 0);

        if (eventName === "ended") {
          markWatched(source, contentId, mediaType, season, episode).catch(() => { });
        } else {
          saveProgress({
            source,
            contentId,
            mediaType,
            title,
            posterPath,
            backdropPath,
            season,
            episode,
            currentTime,
            duration,
          }).catch(() => { });
        }
      } else if (msg.type === "SYNC_HISTORY") {
        const currentTime = Math.max(
          0,
          Number(data.currentTime != null ? data.currentTime : data.progress) || 0
        );
        const duration = Math.max(0, Number(data.duration) || 0);
        if (data.completed === true) {
          markWatched(source, contentId, mediaType, season, episode).catch(() => { });
        } else {
          saveProgress({
            source,
            contentId,
            mediaType,
            title,
            posterPath,
            backdropPath,
            season,
            episode,
            currentTime,
            duration,
          }).catch(() => { });
        }
      }
    }

    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, []);

  // Escape key closes modal or player
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key !== "Escape") return;
      if (confirmState) {
        setConfirmState(null);
      } else if (playerRef.current.open) {
        closePlayer();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [closePlayer, confirmState]);

  const openConfirm = useCallback((options: ConfirmOptions) => {
    setConfirmState(options);
  }, []);

  return (
    <CineFlowContext.Provider
      value={{
        settings,
        updateSettings,
        online,
        showToast,
        openConfirm,
        openPlayer,
        closePlayer,
      }}
    >
      {children}

      {/* Confirmation Modal */}
      {confirmState && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget && !confirmBusy) {
              setConfirmState(null);
            }
          }}
        >
          <div className="modal-dialog">
            <h3 id="confirm-modal-title" className="modal-title">
              {confirmState.title}
            </h3>
            <p className="modal-body">{confirmState.body}</p>
            <div className="modal-actions">
              <button
                type="button"
                className="secondary-button"
                disabled={confirmBusy}
                onClick={() => setConfirmState(null)}
              >
                {confirmState.cancelText || "Cancel"}
              </button>
              <button
                type="button"
                className="primary-button"
                disabled={confirmBusy}
                onClick={async () => {
                  try {
                    setConfirmBusy(true);
                    await confirmState.onConfirm();
                  } finally {
                    setConfirmBusy(false);
                    setConfirmState(null);
                  }
                }}
              >
                {confirmBusy ? "Working…" : confirmState.confirmText || "Confirm"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Full-Screen Video Player Overlay */}
      {player.open && (
        <section className="player-panel" aria-label="Video player">
          <header className="player-toolbar">
            <div className="player-title-wrap">
              <button
                type="button"
                className="player-icon-btn player-back-btn"
                onClick={closePlayer}
                aria-label="Back to details"
                title="Back (ESC)"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M19 12H5" />
                  <path d="m12 19-7-7 7-7" />
                </svg>
                <span>Back</span>
              </button>
              <div className="player-meta-group">
                <h2 className="player-title">
                  {player.item?.title || player.item?.name || "CineFlow Player"}
                </h2>
                <span className="player-subtitle">
                  {formatSubtitle(player.item, player.opts)}
                </span>
              </div>
            </div>

            <div className="player-controls-bar">
              <button
                type="button"
                className="player-icon-btn"
                onClick={() => retryPlayer(false)}
                aria-label="Reload player"
                title="Reload player"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
                  <path d="M3 3v5h5" />
                </svg>
              </button>
              {player.embedUrl && (
                <a
                  href={player.embedUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="player-icon-btn"
                  aria-label="Open in new tab"
                  title="Open in new tab"
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M15 3h6v6" />
                    <path d="M10 14 21 3" />
                    <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                  </svg>
                </a>
              )}
            </div>
          </header>

          <div className="player-frame-wrap">
            {player.embedUrl && !player.error && (
              <iframe
                key={iframeKey}
                src={player.embedUrl}
                title="CineFlow Video Player"
                allowFullScreen
                allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                referrerPolicy="strict-origin-when-cross-origin"
                onLoad={() => {
                  clearLoadTimer();
                  setPlayer((prev) => ({ ...prev, loading: false }));
                }}
                onError={() => {
                  clearLoadTimer();
                  setPlayer((prev) => ({
                    ...prev,
                    loading: false,
                    error:
                      "The video player failed to load. Check your connection and try again.",
                  }));
                }}
              />
            )}

            {player.loading && !player.error && (
              <div className="player-overlay-state" role="status" aria-label="Connecting to player">
                <div className="popcorn-loader" aria-hidden="true">
                  <span className="popcorn-kernel popcorn-k1" />
                  <span className="popcorn-kernel popcorn-k2" />
                  <span className="popcorn-kernel popcorn-k3" />
                  <svg
                    className="popcorn-bucket"
                    width="54"
                    height="54"
                    viewBox="0 0 64 64"
                    fill="none"
                  >
                    <circle cx="24" cy="22" r="7" fill="#F1DFBE" />
                    <circle cx="33" cy="19" r="8" fill="#FFF3D6" />
                    <circle cx="41" cy="23" r="6.5" fill="#E6CFA8" />
                    <path
                      d="M16 26H48L43 56C42.7 57.7 41.2 59 39.5 59H24.5C22.8 59 21.3 57.7 21 56L16 26Z"
                      fill="#1D2029"
                      stroke="#D6B88A"
                      strokeWidth="2.5"
                      strokeLinejoin="round"
                    />
                    <path d="M25 27L27 58" stroke="#D6B88A" strokeOpacity="0.65" strokeWidth="2.5" strokeLinecap="round" />
                    <path d="M32 27V58" stroke="#D6B88A" strokeOpacity="0.65" strokeWidth="2.5" strokeLinecap="round" />
                    <path d="M39 27L37 58" stroke="#D6B88A" strokeOpacity="0.65" strokeWidth="2.5" strokeLinecap="round" />
                  </svg>
                </div>
                <p className="player-loading-title">Connecting to player…</p>
                <p key={quipIndex} className="player-funny-quip">
                  {PLAYER_FUNNY_QUIPS[quipIndex]}
                </p>
              </div>
            )}

            {player.error && (
              <div className="player-overlay-state" role="alert">
                <h3>Playback Unavailable</h3>
                <p>{player.error}</p>
                <p className="player-error-tip">
                  {autoRetrySec !== null ? (
                    <>
                      Auto-retrying in <strong>{autoRetrySec}s</strong>… Streams often load on a second attempt, or tap{" "}
                      <strong>Open in New Tab</strong>.
                    </>
                  ) : (
                    <>
                      Tip: Try hitting <strong>Retry</strong> once or twice—streams often load on a second attempt—or use{" "}
                      <strong>Open in New Tab</strong> to play in a new window.
                    </>
                  )}
                </p>
                <div className="player-error-actions">
                  <button
                    type="button"
                    className="primary-button"
                    onClick={() => retryPlayer(false)}
                  >
                    {autoRetrySec !== null ? `Retry (${autoRetrySec}s)` : "Retry"}
                  </button>
                  {player.embedUrl && (
                    <a
                      href={player.embedUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="secondary-button"
                    >
                      Open in New Tab ↗
                    </a>
                  )}
                  <button
                    type="button"
                    className="secondary-button"
                    onClick={closePlayer}
                  >
                    Exit Player
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* Toast Notification */}
      <div
        className={`toast${toastVisible ? " show" : ""}`}
        role="status"
        aria-live="polite"
      >
        {toastMsg}
      </div>
    </CineFlowContext.Provider>
  );
}
