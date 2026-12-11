"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCineFlow } from "./CineFlowProvider";
import {
  BookmarkIcon,
  CloseIcon,
  FilmIcon,
  GridIcon,
  HomeIcon,
  MenuIcon,
  SearchIcon,
  SettingsIcon,
  SparklesIcon,
  TvIcon,
  WifiIcon,
  WifiOffIcon,
} from "./Icons";

const NAV_ITEMS = [
  { href: "/", label: "Home", Icon: HomeIcon },
  { href: "/movies", label: "Movies", Icon: FilmIcon },
  { href: "/tv", label: "TV Shows", Icon: TvIcon },
  { href: "/anime", label: "Anime", Icon: SparklesIcon },
  { href: "/genres", label: "Genres", Icon: GridIcon },
  { href: "/watchlist", label: "My List", Icon: BookmarkIcon },
  { href: "/search", label: "Search", Icon: SearchIcon },
  { href: "/settings", label: "Settings", Icon: SettingsIcon },
];

function HeaderInner() {
  const pathname = usePathname();
  const { online } = useCineFlow();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <>
      <header className="topbar">
        <Link href="/" className="brand" onClick={() => setMobileOpen(false)}>
          <span className="brand-mark">C</span>
          <span>CINEFLOW</span>
        </Link>

        <nav className="main-nav" aria-label="Main navigation">
          {NAV_ITEMS.map(({ href, label, Icon }) => {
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
          <button
            type="button"
            className="mobile-menu-btn"
            aria-label="Toggle navigation menu"
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((prev) => !prev)}
          >
            {mobileOpen ? <CloseIcon size={18} /> : <MenuIcon size={18} />}
          </button>
        </div>
      </header>

      <nav
        className={`mobile-nav-drawer${mobileOpen ? " open" : ""}`}
        aria-label="Mobile navigation"
      >
        {NAV_ITEMS.map(({ href, label, Icon }) => {
          const current = isActive(href);
          return (
            <Link
              key={href}
              href={href}
              className={`nav-item${current ? " is-current" : ""}`}
              aria-current={current ? "page" : undefined}
              onClick={() => setMobileOpen(false)}
            >
              <Icon size={16} className="nav-icon" />
              <span>{label}</span>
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
      <Link href="/" className="brand">
        <span className="brand-mark">C</span>
        <span>CINEFLOW</span>
      </Link>
      <nav className="main-nav" aria-label="Main navigation">
        {NAV_ITEMS.map(({ href, label, Icon }) => (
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
