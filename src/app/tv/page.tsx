import React from "react";
import type { Metadata } from "next";
import { TvShowsClient } from "@/components/pages/TvShowsClient";

export const metadata: Metadata = {
  title: "TV Shows",
  description:
    "Browse popular, top-rated, and currently airing TV series with season and episode tracking on CineFlow.",
  alternates: { canonical: "/tv" },
};

export default function TvShowsPage() {
  return <TvShowsClient />;
}
