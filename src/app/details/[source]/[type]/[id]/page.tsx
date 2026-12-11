import React, { Suspense } from "react";
import type { Metadata } from "next";
import { DetailsClient } from "@/components/pages/DetailsClient";
import { LoadingState } from "@/components/StateViews";
import { fetchServerDetailMeta } from "@/lib/server-meta";
import type { MediaSource, MediaType } from "@/lib/types";

type DetailParams = Promise<{ source: string; type: string; id: string }>;

export async function generateMetadata({
  params,
}: {
  params: DetailParams;
}): Promise<Metadata> {
  const resolved = await params;
  const source = decodeURIComponent(resolved.source || "tmdb") as MediaSource;
  const mediaType = decodeURIComponent(resolved.type || "movie") as MediaType;
  const id = decodeURIComponent(resolved.id || "");

  const meta = await fetchServerDetailMeta(source, mediaType, id);
  if (!meta) {
    return {
      title: "Title Details",
      description:
        "View overview, cast, episodes, and recommendations on CineFlow.",
    };
  }

  const label = meta.year ? `${meta.title} (${meta.year})` : meta.title;
  const canonical = `/details/${encodeURIComponent(source)}/${encodeURIComponent(
    mediaType
  )}/${encodeURIComponent(id)}`;

  return {
    title: label,
    description: meta.description,
    alternates: { canonical },
    openGraph: {
      title: `${label} | CineFlow`,
      description: meta.description,
      type: mediaType === "movie" ? "video.movie" : "video.tv_show",
      url: canonical,
      images: meta.imageUrl
        ? [{ url: meta.imageUrl, width: 1280, height: 720, alt: meta.title }]
        : [{ url: "/og-image.png", width: 1200, height: 630, alt: meta.title }],
    },
    twitter: {
      card: "summary_large_image",
      title: `${label} | CineFlow`,
      description: meta.description,
      images: meta.imageUrl ? [meta.imageUrl] : ["/og-image.png"],
    },
  };
}

async function DetailJsonLd({ params }: { params: DetailParams }) {
  const resolved = await params;
  const source = decodeURIComponent(resolved.source || "tmdb") as MediaSource;
  const mediaType = decodeURIComponent(resolved.type || "movie") as MediaType;
  const id = decodeURIComponent(resolved.id || "");

  const meta = await fetchServerDetailMeta(source, mediaType, id);
  if (!meta) return null;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": meta.mediaType === "movie" ? "Movie" : "TVSeries",
    name: meta.title,
    description: meta.description,
    image: meta.imageUrl,
    datePublished: meta.year,
    genre: meta.genres,
    ...(meta.rating
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: meta.rating,
            bestRating: 10,
            worstRating: 0,
            ratingCount: 1,
          },
        }
      : {}),
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
    />
  );
}

export default function DetailsPage({ params }: { params: DetailParams }) {
  return (
    <>
      <Suspense fallback={null}>
        <DetailJsonLd params={params} />
      </Suspense>
      <Suspense fallback={<LoadingState message="Loading details…" variant="details" />}>
        <DetailsClient />
      </Suspense>
    </>
  );
}
