import React from "react";
import type { Metadata } from "next";
import { AnimeClient } from "@/components/pages/AnimeClient";

export const metadata: Metadata = {
  title: "Anime",
  description:
    "Explore trending, popular, and top-rated anime series via AniList GraphQL on CineFlow.",
  alternates: { canonical: "/anime" },
};

export default function AnimePage() {
  return <AnimeClient />;
}
