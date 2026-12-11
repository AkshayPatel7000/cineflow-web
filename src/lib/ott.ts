import type { WatchProviderEntry, WatchProviderRegion } from "./types";

export interface ResolvedOttProvider {
  id: number;
  name: string;
  logoPath?: string | null;
  kind: "Stream" | "Free" | "Ads" | "Rent" | "Buy";
  url: string;
  isDirectHomepage: boolean;
}

const PROVIDER_URL_BUILDERS: Array<{
  match: RegExp;
  domains: string[];
  buildSearchUrl: (title: string) => string;
}> = [
  {
    match: /netflix/i,
    domains: ["netflix.com"],
    buildSearchUrl: (t) => `https://www.netflix.com/search?q=${encodeURIComponent(t)}`,
  },
  {
    match: /prime video|amazon prime/i,
    domains: ["primevideo.com", "amazon.com", "amazon.in"],
    buildSearchUrl: (t) =>
      `https://www.primevideo.com/search/ref=atv_nb_sr?phrase=${encodeURIComponent(t)}`,
  },
  {
    match: /amazon video/i,
    domains: ["primevideo.com", "amazon.com"],
    buildSearchUrl: (t) =>
      `https://www.amazon.com/s?k=${encodeURIComponent(t)}&i=instant-video`,
  },
  {
    match: /apple tv/i,
    domains: ["tv.apple.com"],
    buildSearchUrl: (t) => `https://tv.apple.com/search?term=${encodeURIComponent(t)}`,
  },
  {
    match: /jiohotstar|hotstar/i,
    domains: ["hotstar.com", "jiohotstar.com"],
    buildSearchUrl: (t) =>
      `https://www.hotstar.com/in/explore?search_query=${encodeURIComponent(t)}`,
  },
  {
    match: /disney/i,
    domains: ["disneyplus.com"],
    buildSearchUrl: (t) =>
      `https://www.disneyplus.com/search?q=${encodeURIComponent(t)}`,
  },
  {
    match: /jiocinema/i,
    domains: ["jiocinema.com"],
    buildSearchUrl: (t) =>
      `https://www.jiocinema.com/search/${encodeURIComponent(t)}`,
  },
  {
    match: /hulu/i,
    domains: ["hulu.com"],
    buildSearchUrl: (t) => `https://www.hulu.com/search?q=${encodeURIComponent(t)}`,
  },
  {
    match: /\bmax\b|hbo/i,
    domains: ["max.com", "hbomax.com"],
    buildSearchUrl: (t) => `https://play.max.com/search?q=${encodeURIComponent(t)}`,
  },
  {
    match: /paramount/i,
    domains: ["paramountplus.com"],
    buildSearchUrl: (t) =>
      `https://www.paramountplus.com/search/?q=${encodeURIComponent(t)}`,
  },
  {
    match: /peacock/i,
    domains: ["peacocktv.com"],
    buildSearchUrl: (t) =>
      `https://www.peacocktv.com/watch/search?q=${encodeURIComponent(t)}`,
  },
  {
    match: /crunchyroll/i,
    domains: ["crunchyroll.com"],
    buildSearchUrl: (t) =>
      `https://www.crunchyroll.com/search?q=${encodeURIComponent(t)}`,
  },
  {
    match: /zee5/i,
    domains: ["zee5.com"],
    buildSearchUrl: (t) => `https://www.zee5.com/search?q=${encodeURIComponent(t)}`,
  },
  {
    match: /sonyliv/i,
    domains: ["sonyliv.com"],
    buildSearchUrl: (t) => `https://www.sonyliv.com/search?q=${encodeURIComponent(t)}`,
  },
  {
    match: /mubi/i,
    domains: ["mubi.com"],
    buildSearchUrl: (t) =>
      `https://mubi.com/en/search?query=${encodeURIComponent(t)}`,
  },
  {
    match: /youtube/i,
    domains: ["youtube.com", "youtu.be"],
    buildSearchUrl: (t) =>
      `https://www.youtube.com/results?search_query=${encodeURIComponent(t)}`,
  },
  {
    match: /google play/i,
    domains: ["play.google.com"],
    buildSearchUrl: (t) =>
      `https://play.google.com/store/search?q=${encodeURIComponent(t)}&c=movies`,
  },
  {
    match: /tubi/i,
    domains: ["tubitv.com"],
    buildSearchUrl: (t) => `https://tubitv.com/search/${encodeURIComponent(t)}`,
  },
  {
    match: /pluto tv/i,
    domains: ["pluto.tv"],
    buildSearchUrl: (t) => `https://pluto.tv/search/details?q=${encodeURIComponent(t)}`,
  },
];

function homepageMatchesDomains(homepage: string | undefined, domains: string[]): boolean {
  if (!homepage) return false;
  try {
    const host = new URL(homepage).hostname.toLowerCase();
    return domains.some((d) => host === d || host.endsWith(`.${d}`));
  } catch {
    return false;
  }
}

export function resolveOttProviderUrl(
  providerName: string,
  title: string,
  homepage?: string,
  fallbackWatchLink?: string
): { url: string; isDirectHomepage: boolean } {
  const rule = PROVIDER_URL_BUILDERS.find((r) => r.match.test(providerName));
  if (rule) {
    if (homepage && homepageMatchesDomains(homepage, rule.domains)) {
      return { url: homepage, isDirectHomepage: true };
    }
    return { url: rule.buildSearchUrl(title), isDirectHomepage: false };
  }
  return {
    url: fallbackWatchLink || homepage || `https://www.google.com/search?q=${encodeURIComponent(`${title} ${providerName}`)}`,
    isDirectHomepage: false,
  };
}

export function collectRegionProviders(
  regionData: WatchProviderRegion | undefined,
  title: string,
  homepage?: string
): ResolvedOttProvider[] {
  if (!regionData) return [];

  const buckets: Array<{
    kind: ResolvedOttProvider["kind"];
    list?: WatchProviderEntry[];
  }> = [
    { kind: "Stream", list: regionData.flatrate },
    { kind: "Free", list: regionData.free },
    { kind: "Ads", list: regionData.ads },
    { kind: "Rent", list: regionData.rent },
    { kind: "Buy", list: regionData.buy },
  ];

  const seen = new Set<number>();
  const resolved: ResolvedOttProvider[] = [];

  for (const bucket of buckets) {
    if (!Array.isArray(bucket.list)) continue;
    for (const entry of bucket.list) {
      if (!entry || seen.has(entry.provider_id)) continue;
      seen.add(entry.provider_id);
      const { url, isDirectHomepage } = resolveOttProviderUrl(
        entry.provider_name,
        title,
        homepage,
        regionData.link
      );
      resolved.push({
        id: entry.provider_id,
        name: entry.provider_name,
        logoPath: entry.logo_path,
        kind: bucket.kind,
        url,
        isDirectHomepage,
      });
    }
  }

  return resolved;
}

export function detectDefaultRegion(availableRegions: string[]): string {
  if (!availableRegions.length) return "US";

  if (typeof navigator !== "undefined") {
    const lang = navigator.language || "";
    const parts = lang.split(/[-_]/);
    if (parts.length > 1) {
      const regionCode = parts[1].toUpperCase();
      if (availableRegions.includes(regionCode)) return regionCode;
    }
  }

  if (availableRegions.includes("IN")) return "IN";
  if (availableRegions.includes("US")) return "US";
  if (availableRegions.includes("GB")) return "GB";
  return availableRegions[0];
}

export function getRegionDisplayName(code: string): string {
  try {
    if (typeof Intl !== "undefined" && typeof Intl.DisplayNames === "function") {
      const dn = new Intl.DisplayNames(["en"], { type: "region" });
      return dn.of(code) || code;
    }
  } catch {
    // ignore unsupported locale
  }
  return code;
}
