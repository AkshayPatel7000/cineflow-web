import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "CineFlow — Personal Media Discovery",
    short_name: "CineFlow",
    description:
      "Discover Movies, TV Shows, and Anime with personal watchlists, episode progress tracking, and cinematic playback.",
    start_url: "/",
    display: "standalone",
    background_color: "#0B0C0F",
    theme_color: "#0B0C0F",
    orientation: "any",
    categories: ["entertainment", "video"],
    icons: [
      {
        src: "/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
