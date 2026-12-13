"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import { getBackdropUrl, IMAGE_BLUR_DATA_URL } from "@/lib/api/image";
import { formatRating, formatYear, stripHtml, titleOf } from "@/lib/format";
import type { MediaItem } from "@/lib/types";
import { useCineFlow } from "./CineFlowProvider";
import { ExternalLinkIcon, InfoIcon, PlayIcon, StarIcon } from "./Icons";

interface HeroBannerProps {
  item: MediaItem;
  eyebrow?: string;
}

export function HeroBanner({ item, eyebrow }: HeroBannerProps) {
  const { openPlayer } = useCineFlow();

  const bgUrl = getBackdropUrl(item);
  const typeLabel = (item.mediaType || item.media_type || "movie").toUpperCase();
  const title = titleOf(item);
  const rating = formatRating(item);
  const year = formatYear(item);
  const overview =
    stripHtml(item.overview) ||
    "Explore movies, series and anime in one quiet, cinematic space.";

  const source = item.source || (item.mediaType === "anime" ? "anilist" : "tmdb");
  const mediaType = item.mediaType || item.media_type || "movie";
  const id = item.contentId ?? item.id;
  const detailsHref = `/details/${encodeURIComponent(source)}/${encodeURIComponent(
    mediaType
  )}/${encodeURIComponent(String(id))}`;

  return (
    <div className="hero-wrap">
      <section className="hero">
        {bgUrl && (
          <Image
            src={bgUrl}
            alt={title}
            fill
            priority
            sizes="(max-width: 1200px) 100vw, 1280px"
            placeholder="blur"
            blurDataURL={IMAGE_BLUR_DATA_URL}
            style={{ objectFit: "cover", objectPosition: "center 25%", zIndex: 0 }}
          />
        )}
        <div className="hero-shade" style={{ zIndex: 1 }} />
        <div className="hero-copy">
          <p className="eyebrow">
            {eyebrow || `${typeLabel} · CINEFLOW PICK`}
          </p>
          {(rating || year || item.episodes) && (
            <div className="hero-meta">
              {rating && (
                <span className="hero-meta-rating">
                  <StarIcon size={13} />
                  <span>{rating}</span>
                </span>
              )}
              {year && <span>{year}</span>}
              {item.episodes && <span>{item.episodes} Episodes</span>}
            </div>
          )}
          <h1 className="hero-title">{title}</h1>
          <p className="hero-overview">{overview}</p>
          <div className="hero-actions">
            <button
              type="button"
              className="primary-button"
              onClick={() =>
                openPlayer(item, {
                  season: item.season || 1,
                  episode: item.episode || 1,
                  mode: "embed",
                })
              }
            >
              <PlayIcon size={15} />
              <span>Play in Same Window</span>
            </button>
            <button
              type="button"
              className="secondary-button"
              onClick={() =>
                openPlayer(item, {
                  season: item.season || 1,
                  episode: item.episode || 1,
                  mode: "new-tab",
                })
              }
            >
              <ExternalLinkIcon size={15} />
              <span>Open in New Tab</span>
            </button>
            <Link href={detailsHref} prefetch={false} className="secondary-button">
              <InfoIcon size={16} />
              <span>More info</span>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
