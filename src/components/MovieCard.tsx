"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { getPosterUrl, IMAGE_BLUR_DATA_URL } from "@/lib/api/image";
import { formatRating, formatYear, titleOf } from "@/lib/format";
import type { MediaItem } from "@/lib/types";
import { StarIcon } from "./Icons";

interface MovieCardProps {
  item: MediaItem;
  subtitle?: string;
  progress?: number | null;
  badge?: string;
}

function getTypeLabel(mediaType: string): string {
  if (mediaType === "tv") return "Series";
  if (mediaType === "anime") return "Anime";
  return "Movie";
}

export function MovieCard({ item, subtitle, progress, badge }: MovieCardProps) {
  const id = item.contentId ?? item.id;
  const source = item.source || (item.mediaType === "anime" ? "anilist" : "tmdb");
  const mediaType = item.mediaType || item.media_type || "movie";
  const label = titleOf(item);
  const year = formatYear(item);
  const rating = formatRating(item);
  const posterUrl = getPosterUrl(item, "w342");

  const [imgStage, setImgStage] = useState<"primary" | "proxy" | "failed">("primary");

  const badgeText = badge || rating;
  const showStar = !badge && Boolean(rating);
  const resolvedProgress =
    typeof progress === "number"
      ? progress
      : typeof item.progress === "number"
      ? item.progress
      : null;

  const subMeta: string[] = [];
  if (year) subMeta.push(year);
  if (subtitle) {
    subMeta.push(subtitle);
  } else if (item.season && item.episode) {
    subMeta.push(`S${item.season} E${item.episode}`);
  } else {
    subMeta.push(getTypeLabel(mediaType));
  }

  const href = `/details/${encodeURIComponent(source)}/${encodeURIComponent(
    mediaType
  )}/${encodeURIComponent(String(id))}`;

  const activeSrc =
    imgStage === "proxy" && posterUrl
      ? `/api/img?url=${encodeURIComponent(posterUrl)}`
      : posterUrl;

  return (
    <Link href={href} prefetch={false} className="poster-card" aria-label={label}>
      <div className="poster-media">
        {activeSrc && imgStage !== "failed" ? (
          <Image
            unoptimized={imgStage === "proxy"}
            src={activeSrc}
            alt={label}
            fill
            sizes="(max-width: 640px) 150px, 200px"
            placeholder="blur"
            blurDataURL={IMAGE_BLUR_DATA_URL}
            style={{ objectFit: "cover" }}
            onError={() => {
              setImgStage((prev) => (prev === "primary" ? "proxy" : "failed"));
            }}
          />
        ) : (
          <div className="poster-placeholder">CF</div>
        )}
        {badgeText && (
          <span className="poster-badge">
            {showStar && <StarIcon size={11} />}
            <span>{badgeText}</span>
          </span>
        )}
        {resolvedProgress !== null && resolvedProgress > 0 && (
          <div className="poster-progress-track">
            <div
              className="poster-progress-bar"
              style={{
                width: `${Math.max(0, Math.min(100, Math.round(resolvedProgress)))}%`,
              }}
            />
          </div>
        )}
      </div>
      <div className="poster-info">
        <span className="poster-title">{label}</span>
        <span className="poster-meta">{subMeta.join(" · ")}</span>
      </div>
    </Link>
  );
}
