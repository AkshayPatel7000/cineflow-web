import React, { Suspense } from "react";
import type { Metadata } from "next";
import { MoviesClient } from "@/components/pages/MoviesClient";
import { LoadingState } from "@/components/StateViews";

export const metadata: Metadata = {
  title: "Movies",
  description:
    "Discover popular, top-rated, and newest movies filtered by streaming platform, genre, release year, and rating on CineFlow.",
  alternates: { canonical: "/movies" },
};

export default function MoviesPage() {
  return (
    <Suspense fallback={<LoadingState message="Loading movies…" />}>
      <MoviesClient />
    </Suspense>
  );
}
