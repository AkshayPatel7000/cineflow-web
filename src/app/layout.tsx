import type { Metadata, Viewport } from "next";
import { Inter, Newsreader } from "next/font/google";
import { AmbientBackground } from "@/components/AmbientBackground";
import { CineFlowProvider } from "@/components/CineFlowProvider";
import { Footer } from "@/components/Footer";
import { GoogleAnalytics } from "@/components/GoogleAnalytics";
import { Header } from "@/components/Header";
import { NavigationProgress } from "@/components/NavigationProgress";
import { PageTransition } from "@/components/PageTransition";
import { TvRemoteNavigation } from "@/components/TvRemoteNavigation";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const newsreader = Newsreader({
  variable: "--font-serif-display",
  subsets: ["latin"],
  weight: ["400", "500"],
  display: "swap",
});

const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL || "https://cineflow.app";

export const viewport: Viewport = {
  themeColor: "#0B0C0F",
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "CineFlow — Personal Media Discovery",
    template: "%s | CineFlow",
  },
  description:
    "Browse Movies and TV Shows via TMDB, discover Anime via AniList, filter by genre, and manage your personal Watchlist and Continue Watching library.",
  applicationName: "CineFlow",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "CineFlow",
  },
  formatDetection: {
    telephone: false,
  },
  keywords: [
    "CineFlow",
    "movies",
    "TV shows",
    "anime",
    "TMDB",
    "AniList",
    "watchlist",
    "streaming discovery",
  ],
  authors: [{ name: "CineFlow" }],
  creator: "CineFlow",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "/",
    siteName: "CineFlow",
    title: "CineFlow — Personal Media Discovery",
    description:
      "Movies, TV Shows, and Anime in one quiet, cinematic space.",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "CineFlow — Personal Media Discovery",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "CineFlow — Personal Media Discovery",
    description:
      "Movies, TV Shows, and Anime in one quiet, cinematic space.",
    images: ["/og-image.png"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/apple-icon.png", sizes: "180x180", type: "image/png" }],
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${inter.variable} ${newsreader.variable}`}>
      <body data-theme="cinematic">
        <GoogleAnalytics />
        <CineFlowProvider>
          <div className="app-shell">
            <TvRemoteNavigation />
            <NavigationProgress />
            <AmbientBackground />
            <Header />
            <main className="app-main">
              <PageTransition>{children}</PageTransition>
            </main>
            <Footer />
          </div>
        </CineFlowProvider>
      </body>
    </html>
  );
}
