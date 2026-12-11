# CineFlow Web — Next.js Personal Media Discovery App

A minimal, cinematic Next.js web application adapted from the `CineFlowTV` LG webOS application. CineFlow Web uses the same design system, TMDB v3 and AniList GraphQL APIs, IndexedDB local library/caching (`CineFlowDB`), and Vidly Pro player integration, tailored for desktop and mobile web browsers.

## Features

- **Cinematic Design System**: `#0B0C0F` cinema background (plus `AMOLED` and `Slate` themes), `#17191E` surfaces, `#D6B88A` warm gold accents, `#F2F0EB` primary text, 16:9 hero banners, and 2:3 poster cards.
- **Responsive Web Navigation**: Sticky translucent navbar with mobile drawer menu, horizontal content rows with scroll controls, and deep-linked App Router pages (`/`, `/movies`, `/tv`, `/anime`, `/watchlist`, `/search`, `/settings`, `/details/[source]/[type]/[id]`).
- **Catalogue & Discovery**:
  - **Home (`/`)**: Hero banner, Continue Watching, Trending Movies, Popular TV Shows, Anime Trending, Top Rated Movies, and My Watchlist.
  - **Movies (`/movies`) & TV Shows (`/tv`)**: TMDB v3 discovery with genre, release year, rating, and sort/category filters, plus season/episode selection with stills and watched/resume indicators.
  - **Anime (`/anime`)**: AniList GraphQL discovery and details.
  - **Search (`/search`)**: 400ms debounced search across Movies, TV Shows, and Anime with URL query syncing (`?q=...`).
- **Local Library & Caching**: IndexedDB storage (`watchlist`, `watch_history`, `episode_progress`, `settings`, `metadata_cache`) with 6h trending / 24h details TTL and `localStorage` fallback.
- **Vidly Pro Player**: Full-screen embedded iframe player overlay with origin-checked `VIDLY_PLAYER_EVENT` / `SYNC_HISTORY` progress tracking, Reload/Open Tab controls, and `Escape` shortcut.

## Getting Started

```bash
cd cineflow-web
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Environment Variables

Set your TMDB v3 API key in `.env.local` (see `.env.example`):

```env
NEXT_PUBLIC_TMDB_API_KEY=your_tmdb_v3_api_key
```

> **Attribution & Authorization:** TMDB requires attribution for non-commercial API use. Only stream or embed content you are authorized to watch or distribute.
