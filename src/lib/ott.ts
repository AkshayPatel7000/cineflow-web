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

export interface OttPlatformOption {
  slug: string;
  name: string;
  logoPath: string;
  providerIdsByRegion: Record<string, string>;
  defaultProviderId: string;
}

export const OTT_PLATFORMS: OttPlatformOption[] = [
  {
    slug: "netflix",
    name: "Netflix",
    logoPath: "/rK1KljqmbvO9HQa1PBFLILWah72.png",
    providerIdsByRegion: { IN: "8", US: "8", GB: "8", CA: "8", AU: "8" },
    defaultProviderId: "8",
  },
  {
    slug: "prime",
    name: "Prime Video",
    logoPath: "/gMZdpavHmxFNnLpMHwVxfqeux2g.png",
    providerIdsByRegion: { IN: "119", US: "9", GB: "9", CA: "119", AU: "119" },
    defaultProviderId: "119|9",
  },
  {
    slug: "hotstar",
    name: "JioHotstar",
    logoPath: "/ledoS6EgdjTNq8F1e6wubUQer18.png",
    providerIdsByRegion: { IN: "2336", US: "337", GB: "337" },
    defaultProviderId: "2336",
  },
  {
    slug: "zee5",
    name: "ZEE5",
    logoPath: "/uQvhdtB8skccsGHmvKi3y5bqBsX.png",
    providerIdsByRegion: { IN: "232" },
    defaultProviderId: "232",
  },
  {
    slug: "sonyliv",
    name: "SonyLIV",
    logoPath: "/coM4QWbmIOa0xJ5cGR9BRmoV25B.png",
    providerIdsByRegion: { IN: "237" },
    defaultProviderId: "237",
  },
  {
    slug: "appletv",
    name: "Apple TV+",
    logoPath: "/v9SnyvYt0U3KGgBH3Sbh3z4yODe.png",
    providerIdsByRegion: { IN: "350", US: "350", GB: "350", CA: "350", AU: "350" },
    defaultProviderId: "350",
  },
  {
    slug: "disney",
    name: "Disney+",
    logoPath: "/5eZ872CghnHFLB1j8grszbrx0dx.png",
    providerIdsByRegion: { IN: "2336", US: "337", GB: "337", CA: "337", AU: "337" },
    defaultProviderId: "337",
  },
  {
    slug: "hulu",
    name: "Hulu",
    logoPath: "/44uAnmSqvA4yBOdbPWN8YgQHjWm.png",
    providerIdsByRegion: { US: "15" },
    defaultProviderId: "15",
  },
  {
    slug: "crunchyroll",
    name: "Crunchyroll",
    logoPath: "/uFL3c4Cq8M6WoLymlC5Y8bmGytV.png",
    providerIdsByRegion: { IN: "283", US: "283", GB: "283", CA: "283", AU: "283" },
    defaultProviderId: "283",
  },
  {
    slug: "mxplayer",
    name: "MX Player",
    logoPath: "/kqwaac38jeFJRkZj9FJ09MYiyJE.png",
    providerIdsByRegion: { IN: "515" },
    defaultProviderId: "515",
  },
  {
    slug: "mubi",
    name: "MUBI",
    logoPath: "/k7iSlvgWzZuO4zU5PcBjhABMuia.png",
    providerIdsByRegion: { IN: "11", US: "11", GB: "11", CA: "11", AU: "11" },
    defaultProviderId: "11",
  },
];

export const OTT_FILTER_REGIONS = [
  { code: "IN", label: "India" },
  { code: "US", label: "United States" },
  { code: "GB", label: "United Kingdom" },
  { code: "CA", label: "Canada" },
  { code: "AU", label: "Australia" },
];

export function getPlatformProviderId(
  platform: OttPlatformOption,
  region: string
): string {
  return platform.providerIdsByRegion[region] || platform.defaultProviderId;
}

export function getPlatformQueryRegion(
  platform: OttPlatformOption,
  region: string
): string {
  if (platform.providerIdsByRegion[region]) return region;
  const keys = Object.keys(platform.providerIdsByRegion);
  return keys[0] || region;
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
