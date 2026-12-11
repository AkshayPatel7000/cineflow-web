"use client";

import React, { useRef } from "react";
import type { MediaItem } from "@/lib/types";
import { ChevronLeftIcon, ChevronRightIcon } from "./Icons";
import { MovieCard } from "./MovieCard";

interface ContentRowProps {
  title: string;
  items: MediaItem[];
}

export function ContentRow({ title, items }: ContentRowProps) {
  const stripRef = useRef<HTMLDivElement | null>(null);

  if (!items || !items.length) return null;

  const scrollByAmount = (direction: -1 | 1) => {
    const el = stripRef.current;
    if (!el) return;
    const distance = Math.max(320, Math.floor(el.clientWidth * 0.75));
    el.scrollBy({ left: direction * distance, behavior: "smooth" });
  };

  return (
    <section className="media-row">
      <div className="row-heading">
        <h2>{title}</h2>
        <div className="row-heading-right">
          <span className="row-count">
            {String(items.length).padStart(2, "0")} TITLES
          </span>
          <div className="row-scroll-controls">
            <button
              type="button"
              className="row-scroll-btn"
              aria-label={`Scroll ${title} left`}
              onClick={() => scrollByAmount(-1)}
            >
              <ChevronLeftIcon size={15} />
            </button>
            <button
              type="button"
              className="row-scroll-btn"
              aria-label={`Scroll ${title} right`}
              onClick={() => scrollByAmount(1)}
            >
              <ChevronRightIcon size={15} />
            </button>
          </div>
        </div>
      </div>

      <div ref={stripRef} className="poster-strip">
        {items.map((item) => {
          const key = `${item.source}:${item.mediaType}:${item.contentId ?? item.id}`;
          return <MovieCard key={key} item={item} />;
        })}
      </div>
    </section>
  );
}
