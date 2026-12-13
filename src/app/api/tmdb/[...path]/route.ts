import { NextRequest, NextResponse } from "next/server";
import { CINEFLOW_CONFIG, hasValidTmdbKey } from "@/lib/config";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  const apiKey = process.env.TMDB_API_KEY || CINEFLOW_CONFIG.tmdbApiKey;
  if (!apiKey || (!hasValidTmdbKey() && !process.env.TMDB_API_KEY)) {
    return NextResponse.json(
      { error: "TMDB API key is missing on server." },
      { status: 500 }
    );
  }

  const { path } = await context.params;
  const cleanPath = (path || []).map((seg) => encodeURIComponent(seg)).join("/");
  const targetUrl = new URL(`${CINEFLOW_CONFIG.tmdbBaseUrl}/${cleanPath}`);

  request.nextUrl.searchParams.forEach((value, key) => {
    if (key !== "api_key") {
      targetUrl.searchParams.set(key, value);
    }
  });
  targetUrl.searchParams.set("api_key", apiKey);
  if (!targetUrl.searchParams.has("language")) {
    targetUrl.searchParams.set("language", CINEFLOW_CONFIG.tmdbLanguage || "en-US");
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);

  try {
    const res = await fetch(targetUrl.toString(), {
      method: "GET",
      headers: { Accept: "application/json" },
      signal: controller.signal,
      next: { revalidate: 1800 },
    });
    clearTimeout(timer);

    const body = await res.text();
    return new NextResponse(body, {
      status: res.status,
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": res.ok
          ? "public, s-maxage=1800, stale-while-revalidate=86400"
          : "no-store",
      },
    });
  } catch (err) {
    clearTimeout(timer);
    const isTimeout = err instanceof Error && err.name === "AbortError";
    return NextResponse.json(
      {
        error: isTimeout
          ? "TMDB request timed out from server."
          : "Unable to reach TMDB from server.",
      },
      { status: isTimeout ? 504 : 502 }
    );
  }
}
