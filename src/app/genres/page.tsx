import React, { Suspense } from "react";
import type { Metadata } from "next";
import { GenresClient } from "@/components/pages/GenresClient";
import { LoadingState } from "@/components/StateViews";

export const metadata: Metadata = {
  title: "Browse by Genre",
  description:
    "Explore Movies, TV Shows, and Anime organized by genre on CineFlow.",
  alternates: { canonical: "/genres" },
};

export default function GenresPage() {
  return (
    <Suspense fallback={<LoadingState message="Loading genres…" />}>
      <GenresClient />
    </Suspense>
  );
}
