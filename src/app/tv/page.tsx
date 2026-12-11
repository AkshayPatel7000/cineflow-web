import React, { Suspense } from "react";
import type { Metadata } from "next";
import { TvShowsClient } from "@/components/pages/TvShowsClient";
import { LoadingState } from "@/components/StateViews";

export const metadata: Metadata = {
  title: "TV Shows",
  description:
    "Browse popular, top-rated, and currently airing TV series filtered by streaming platform and genre on CineFlow.",
  alternates: { canonical: "/tv" },
};

export default function TvShowsPage() {
  return (
    <Suspense fallback={<LoadingState message="Loading TV shows…" />}>
      <TvShowsClient />
    </Suspense>
  );
}
