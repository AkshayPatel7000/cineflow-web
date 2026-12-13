import type { MetadataRoute } from "next";

const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL || "https://cineflow.app";

export default function sitemap(): MetadataRoute.Sitemap {
  const routes = [
    "",
    "/movies",
    "/tv",
    "/anime",
    "/universes",
    "/genres",
    "/search",
    "/watchlist",
    "/settings",
  ];

  return routes.map((route) => ({
    url: `${SITE_URL}${route}`,
    changeFrequency: route === "" ? "daily" : "weekly",
    priority: route === "" ? 1 : 0.8,
  }));
}
