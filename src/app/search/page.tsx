import React, { Suspense } from "react";
import type { Metadata } from "next";
import { SearchClient } from "@/components/pages/SearchClient";
import { LoadingState } from "@/components/StateViews";

export const metadata: Metadata = {
  title: "Search",
  description:
    "Search across Movies, TV Shows, and Anime in real time on CineFlow.",
  alternates: { canonical: "/search" },
};

export default function SearchPage() {
  return (
    <Suspense fallback={<LoadingState message="Loading search…" />}>
      <SearchClient />
    </Suspense>
  );
}
