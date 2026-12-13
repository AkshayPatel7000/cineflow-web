import { NextRequest, NextResponse } from "next/server";
import { CINEFLOW_CONFIG } from "@/lib/config";

export async function POST(request: NextRequest) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);

  try {
    const payload = await request.text();
    const res = await fetch(CINEFLOW_CONFIG.anilistUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: payload,
      signal: controller.signal,
    });
    clearTimeout(timer);

    const body = await res.text();
    return new NextResponse(body, {
      status: res.status,
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": res.ok
          ? "public, s-maxage=900, stale-while-revalidate=3600"
          : "no-store",
      },
    });
  } catch (err) {
    clearTimeout(timer);
    const isTimeout = err instanceof Error && err.name === "AbortError";
    return NextResponse.json(
      {
        error: isTimeout
          ? "AniList request timed out from server."
          : "Unable to reach AniList from server.",
      },
      { status: isTimeout ? 504 : 502 }
    );
  }
}
