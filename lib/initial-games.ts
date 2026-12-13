import "server-only";
import { cacheLife } from "next/cache";
import { getRankedGames } from "./games";
import { LEAGUE_IDS } from "./leagues";
import type { GamesResponse } from "./types";

const DEFAULT_CACHE_SECONDS = 20;

function cacheSeconds(): number {
  const n = Number(process.env.API_CACHE_SECONDS);
  return Number.isInteger(n) && n >= 1 ? n : DEFAULT_CACHE_SECONDS;
}

/**
 * The ranking for the first HTML response. Cached in memory for the same
 * window as the /api/games CDN cache (20 s fresh, then served stale while it
 * refreshes, gone after 60 s), so a busy instance doesn't hit ESPN per view.
 */
async function rankedGames(demo: boolean): Promise<GamesResponse> {
  "use cache";
  const body = await getRankedGames({ demo });
  if (demo) {
    cacheLife("max");
  } else if (body.errors.length === LEAGUE_IDS.length) {
    // Every league failed: keep this for as little time as allowed, so the
    // next view tries ESPN again.
    cacheLife({ stale: 0, revalidate: 1, expire: 2 });
  } else {
    const fresh = cacheSeconds();
    cacheLife({ stale: 0, revalidate: fresh, expire: fresh * 3 });
  }
  return body;
}

/**
 * Data to render on the server, or undefined when there's nothing worth
 * rendering (every league failed). Then the browser shows its own loading
 * and error states, exactly as before.
 */
export async function getInitialGames(
  demo: boolean,
): Promise<GamesResponse | undefined> {
  try {
    const body = await rankedGames(demo);
    return body.errors.length === LEAGUE_IDS.length ? undefined : body;
  } catch {
    return undefined;
  }
}
