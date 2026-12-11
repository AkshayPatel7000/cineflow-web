import { CINEFLOW_CONFIG } from "../config";

function isAbsoluteUrl(url: unknown): url is string {
  return typeof url === "string" && /^https?:\/\//i.test(url);
}

export function tmdbImageUrl(path: string | null | undefined, size?: string): string {
  if (!path) return "";
  if (isAbsoluteUrl(path)) return path;
  const cleanPath = String(path).startsWith("/") ? path : `/${path}`;
  const resolvedSize = size || CINEFLOW_CONFIG.imageSize || "w500";
  return `${CINEFLOW_CONFIG.imageBase}${resolvedSize}${cleanPath}`;
}

export function getPosterUrl(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  itemOrPath: any,
  size = "w500"
): string {
  if (!itemOrPath) return "";
  if (typeof itemOrPath === "string") {
    return isAbsoluteUrl(itemOrPath) ? itemOrPath : tmdbImageUrl(itemOrPath, size);
  }
  if (itemOrPath.posterUrl && isAbsoluteUrl(itemOrPath.posterUrl)) {
    return itemOrPath.posterUrl;
  }
  if (itemOrPath.posterPath) {
    return isAbsoluteUrl(itemOrPath.posterPath)
      ? itemOrPath.posterPath
      : tmdbImageUrl(itemOrPath.posterPath, size);
  }
  if (itemOrPath.poster_path) {
    return tmdbImageUrl(itemOrPath.poster_path, size);
  }
  if (itemOrPath.coverImage) {
    return (
      itemOrPath.coverImage.extraLarge ||
      itemOrPath.coverImage.large ||
      itemOrPath.coverImage.medium ||
      ""
    );
  }
  return "";
}

export function getBackdropUrl(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  itemOrPath: any,
  size?: string
): string {
  if (!itemOrPath) return "";
  const targetSize = size || CINEFLOW_CONFIG.backdropSize || "original";
  if (typeof itemOrPath === "string") {
    return isAbsoluteUrl(itemOrPath) ? itemOrPath : tmdbImageUrl(itemOrPath, targetSize);
  }
  if (itemOrPath.backdropUrl && isAbsoluteUrl(itemOrPath.backdropUrl)) {
    return itemOrPath.backdropUrl;
  }
  if (itemOrPath.backdropPath) {
    return isAbsoluteUrl(itemOrPath.backdropPath)
      ? itemOrPath.backdropPath
      : tmdbImageUrl(itemOrPath.backdropPath, targetSize);
  }
  if (itemOrPath.backdrop_path) {
    return tmdbImageUrl(itemOrPath.backdrop_path, targetSize);
  }
  if (itemOrPath.bannerImage) return itemOrPath.bannerImage;
  if (itemOrPath.coverImage) {
    return itemOrPath.coverImage.extraLarge || itemOrPath.coverImage.large || "";
  }
  return "";
}

export function getStillUrl(path: string | null | undefined, size = "w300"): string {
  if (!path) return "";
  if (isAbsoluteUrl(path)) return path;
  return tmdbImageUrl(path, size);
}
