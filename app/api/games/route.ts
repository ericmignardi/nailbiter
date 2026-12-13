import type { NextRequest } from "next/server";
import { getRankedGames } from "@/lib/games";
import { LEAGUE_IDS } from "@/lib/leagues";

const DEFAULT_CACHE_SECONDS = 20;

function cacheSeconds(): number {
  const n = Number(process.env.API_CACHE_SECONDS);
  return Number.isInteger(n) && n >= 0 ? n : DEFAULT_CACHE_SECONDS;
}

export async function GET(request: NextRequest) {
  const demo = request.nextUrl.searchParams.get("demo") === "1";
  const body = await getRankedGames({ demo });

  // Every league failed: report it as an error and don't let the CDN cache it.
  if (body.errors.length === LEAGUE_IDS.length) {
    return Response.json(body, {
      status: 503,
      headers: { "Cache-Control": "no-store" },
    });
  }

  return Response.json(body, {
    headers: {
      "Cache-Control": `public, s-maxage=${cacheSeconds()}, stale-while-revalidate=40`,
    },
  });
}
