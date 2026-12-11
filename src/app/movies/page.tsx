import React from "react";
import type { Metadata } from "next";
import { MoviesClient } from "@/components/pages/MoviesClient";

export const metadata: Metadata = {
  title: "Movies",
  description:
    "Discover popular, top-rated, and newest movies filtered by genre, release year, and rating on CineFlow.",
  alternates: { canonical: "/movies" },
};

export default function MoviesPage() {
  return <MoviesClient />;
}
