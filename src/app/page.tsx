import React from "react";
import type { Metadata } from "next";
import { HomeClient } from "@/components/pages/HomeClient";

export const metadata: Metadata = {
  title: { absolute: "CineFlow — Personal Media Discovery" },
  description:
    "Discover trending movies, popular TV series, trending anime, and continue watching where you left off on CineFlow.",
  alternates: { canonical: "/" },
};

export default function HomePage() {
  return <HomeClient />;
}
