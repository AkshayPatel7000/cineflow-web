const STORAGE_KEY = "cineflow:recent_searches";
const MAX_RECENT = 6;

export function getRecentSearches(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((x): x is string => typeof x === "string" && x.trim().length > 0)
      : [];
  } catch {
    return [];
  }
}

export function addRecentSearch(query: string): string[] {
  const q = query.trim();
  if (!q || typeof window === "undefined") return getRecentSearches();
  const prev = getRecentSearches().filter(
    (item) => item.toLowerCase() !== q.toLowerCase()
  );
  const next = [q, ...prev].slice(0, MAX_RECENT);
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
  return next;
}

export function removeRecentSearch(query: string): string[] {
  if (typeof window === "undefined") return [];
  const next = getRecentSearches().filter(
    (item) => item.toLowerCase() !== query.trim().toLowerCase()
  );
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
  return next;
}

export function clearRecentSearches(): string[] {
  if (typeof window === "undefined") return [];
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
  return [];
}
