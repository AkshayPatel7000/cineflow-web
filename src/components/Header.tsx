"use client";

import React, { Suspense } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCineFlow } from "./CineFlowProvider";
import {
  BookmarkIcon,
  FilmIcon,
  GridIcon,
  HomeIcon,
  SearchIcon,
  SettingsIcon,
  SparklesIcon,
  TvIcon,
  WifiIcon,
  WifiOffIcon,
} from "./Icons";

const DESKTOP_NAV_ITEMS = [
  { href: "/", label: "Home", Icon: HomeIcon },
  { href: "/movies", label: "Movies", Icon: FilmIcon },
  { href: "/tv", label: "TV Shows", Icon: TvIcon },
  { href: "/anime", label: "Anime", Icon: SparklesIcon },
  { href: "/genres", label: "Genres", Icon: GridIcon },
  { href: "/watchlist", label: "My List", Icon: BookmarkIcon },
  { href: "/search", label: "Search", Icon: SearchIcon },
  { href: "/settings", label: "Settings", Icon: SettingsIcon },
];

const MOBILE_BOTTOM_TABS = [
  { href: "/", label: "Home", Icon: HomeIcon },
  { href: "/movies", label: "Movies", Icon: FilmIcon },
  { href: "/tv", label: "TV", Icon: TvIcon },
  { href: "/genres", label: "Genres", Icon: GridIcon },
  { href: "/watchlist", label: "My List", Icon: BookmarkIcon },
];

function BrandLogo() {
  return (
    <Link href="/" className="brand">
      <img
        src="/icon-192.png"
        alt=""
        width={34}
        height={34}
        className="brand-mark"
      />
      <span>CINEFLOW</span>
    </Link>
  );
}

function HeaderInner() {
  const pathname = usePathname();
  const { online } = useCineFlow();

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <>
      <header className="topbar">
        <BrandLogo />

        <nav className="main-nav" aria-label="Main navigation">
          {DESKTOP_NAV_ITEMS.map(({ href, label, Icon }) => {
            const current = isActive(href);
            return (
              <Link
                key={href}
                href={href}
                className={`nav-item${current ? " is-current" : ""}`}
                aria-current={current ? "page" : undefined}
              >
                <Icon size={15} className="nav-icon" />
                <span>{label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="top-actions">
          <span
            className={`network-badge${online ? "" : " offline"}`}
            aria-live="polite"
          >
            {online ? <WifiIcon size={13} /> : <WifiOffIcon size={13} />}
            <span>{online ? "Online" : "Offline"}</span>
          </span>

          {/* Compact mobile quick actions */}
          <div className="mobile-top-actions">
            {!online && (
              <span className="mobile-offline-dot" title="Offline mode" aria-label="Offline">
                <WifiOffIcon size={14} />
              </span>
            )}
            <Link
              href="/anime"
              className={`mobile-pill-link${isActive("/anime") ? " is-current" : ""}`}
            >
              <SparklesIcon size={13} />
              <span>Anime</span>
            </Link>
            <Link
              href="/search"
              className={`mobile-icon-link${isActive("/search") ? " is-current" : ""}`}
              aria-label="Search"
            >
              <SearchIcon size={17} />
            </Link>
            <Link
              href="/settings"
              className={`mobile-icon-link${isActive("/settings") ? " is-current" : ""}`}
              aria-label="Settings"
            >
              <SettingsIcon size={17} />
            </Link>
          </div>
        </div>
      </header>

      {/* Native-style Fixed Bottom Tab Bar for Mobile / Tablet */}
      <nav className="mobile-bottom-nav" aria-label="Mobile bottom navigation">
        {MOBILE_BOTTOM_TABS.map(({ href, label, Icon }) => {
          const current = isActive(href);
          return (
            <Link
              key={href}
              href={href}
              className={`bottom-tab-item${current ? " is-current" : ""}`}
              aria-current={current ? "page" : undefined}
            >
              <span className="bottom-tab-icon-wrap">
                <Icon size={20} />
              </span>
              <span className="bottom-tab-label">{label}</span>
            </Link>
          );
        })}
      </nav>
    </>
  );
}

function HeaderFallback() {
  return (
    <header className="topbar">
      <BrandLogo />
      <nav className="main-nav" aria-label="Main navigation">
        {DESKTOP_NAV_ITEMS.map(({ href, label, Icon }) => (
          <Link key={href} href={href} className="nav-item">
            <Icon size={15} className="nav-icon" />
            <span>{label}</span>
          </Link>
        ))}
      </nav>
      <div className="top-actions">
        <span className="network-badge">
          <WifiIcon size={13} />
          <span>Online</span>
        </span>
      </div>
    </header>
  );
}

export function Header() {
  return (
    <Suspense fallback={<HeaderFallback />}>
      <HeaderInner />
    </Suspense>
  );
}
