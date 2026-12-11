import { CINEFLOW_CONFIG } from "./config";
import type { MediaItem, MediaType, PlayOptions } from "./types";

export function getVidlyOrigin(): string {
  return CINEFLOW_CONFIG.vidly.origin || "https://vidly.pro";
}

function applyTemplate(
  template: string,
  tokens: Record<string, string | number>
): string {
  let out = String(template || "");
  for (const [key, val] of Object.entries(tokens)) {
    out = out.replace(new RegExp(`\\{${key}\\}`, "g"), encodeURIComponent(String(val)));
  }
  return out;
}

function resolveMediaType(item: MediaItem | null | undefined, opts?: PlayOptions): MediaType {
  if (opts?.mediaType) return opts.mediaType;
  if (!item) return "movie";
  return (
    item.mediaType ||
    item.media_type ||
    (item.source === "anilist" ? "anime" : "movie")
  );
}

function resolveExternalId(
  item: MediaItem | null | undefined,
  opts?: PlayOptions & { externalId?: string | number; id?: string | number }
): string | number {
  if (opts?.externalId != null) return opts.externalId;
  if (opts?.id != null) return opts.id;
  if (!item) return "";
  return item.externalId != null ? item.externalId : item.id != null ? item.id : "";
}

export function canPlayMedia(
  item: MediaItem | null | undefined,
  opts?: PlayOptions
): { ok: boolean; reason?: string } {
  const v = CINEFLOW_CONFIG.vidly;
  const mediaType = resolveMediaType(item, opts);
  const id = resolveExternalId(item, opts);

  if (!id) return { ok: false, reason: "Missing content ID for playback." };
  if (mediaType === "movie") {
    if (!v.movieTemplate) {
      return { ok: false, reason: "Movie playback template is not configured." };
    }
    return { ok: true };
  }
  if (mediaType === "tv") {
    if (!v.tvTemplate) {
      return { ok: false, reason: "TV playback route is not configured." };
    }
    return { ok: true };
  }
  if (mediaType === "anime") {
    if (!v.animeTemplate) {
      return { ok: false, reason: "Anime playback route is not configured." };
    }
    return { ok: true };
  }
  return { ok: false, reason: `Unsupported media type: ${mediaType}` };
}

export function buildVidlyUrl(
  item: MediaItem,
  opts: PlayOptions & { defaultAutoplay?: boolean } = {}
): string {
  const v = CINEFLOW_CONFIG.vidly;
  const check = canPlayMedia(item, opts);
  if (!check.ok) {
    throw new Error(check.reason || "Playback unavailable.");
  }

  const mediaType = resolveMediaType(item, opts);
  const id = resolveExternalId(item, opts);
  const season = opts.season != null ? Number(opts.season) : 1;
  const episode = opts.episode != null ? Number(opts.episode) : 1;
  const provider = item.source || "anilist";
  const audioMode = opts.audio || "sub";
  const malId = item.idMal || "";

  let path = "";
  if (mediaType === "movie") {
    path = applyTemplate(v.movieTemplate, { id, tmdb_id: id });
  } else if (mediaType === "tv") {
    path = applyTemplate(v.tvTemplate, { id, tmdb_id: id, season, episode });
  } else {
    path = applyTemplate(v.animeTemplate, {
      id,
      anilist_id: id,
      mal_id: malId || id,
      episode,
      provider,
      audio: audioMode,
      sub_dub: audioMode,
    });
  }

  const url = new URL(path, getVidlyOrigin());
  const autoplay =
    opts.autoplay != null
      ? opts.autoplay
        ? 1
        : 0
      : opts.defaultAutoplay != null
      ? opts.defaultAutoplay
        ? 1
        : 0
      : v.autoplay ?? 0;

  url.searchParams.set("theme", v.theme || "slate");
  if (v.accent) url.searchParams.set("color", v.accent);
  url.searchParams.set("autoplay", String(autoplay));

  if (opts.startTime && Number(opts.startTime) > 0) {
    url.searchParams.set("t", String(Math.floor(Number(opts.startTime))));
  }

  return url.toString();
}
