import React from "react";
import type { Metadata } from "next";
import { WatchlistClient } from "@/components/pages/WatchlistClient";

export const metadata: Metadata = {
  title: "My List",
  description:
    "View your saved Watchlist and Watch History with resume positions on CineFlow.",
  robots: { index: false, follow: true },
  alternates: { canonical: "/watchlist" },
};

export default function WatchlistPage() {
  return <WatchlistClient />;
}
