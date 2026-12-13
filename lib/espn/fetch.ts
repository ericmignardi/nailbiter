import { LEAGUE_IDS, LEAGUES } from "../leagues";
import type { LeagueConfig, LeagueId } from "../types";

// The only code that talks to ESPN. URLs are built from the LEAGUES config and
// checked against a fixed allowlist, never from user input.

const ESPN_BASE = "https://site.api.espn.com/apis/site/v2/sports/";
const DEFAULT_TIMEOUT_MS = 4000;

export function scoreboardUrl(league: LeagueConfig): string {
  const query = league.query ? `?${league.query}` : "";
  return `${ESPN_BASE}${league.espnPath}/scoreboard${query}`;
}

/** Every URL the server is allowed to request. */
export const ALLOWED_URLS: ReadonlySet<string> = new Set(
  LEAGUE_IDS.map((id) => scoreboardUrl(LEAGUES[id])),
);

export type LeagueFetchResult =
  | { league: LeagueId; ok: true; data: unknown }
  | { league: LeagueId; ok: false; message: string };

function timeoutMs(): number {
  const n = Number(process.env.ESPN_TIMEOUT_MS);
  return Number.isFinite(n) && n > 0 ? n : DEFAULT_TIMEOUT_MS;
}

async function fetchLeague(url: string, ms: number): Promise<unknown> {
  if (!ALLOWED_URLS.has(url)) throw new Error("URL not in allowlist");
  let res: Response;
  try {
    res = await fetch(url, {
      signal: AbortSignal.timeout(ms),
      cache: "no-store",
      headers: { accept: "application/json" },
    });
  } catch (err) {
    const name = (err as Error)?.name;
    if (name === "TimeoutError" || name === "AbortError") {
      throw new Error(`timed out after ${ms} ms`);
    }
    throw new Error("network error");
  }
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  try {
    return await res.json();
  } catch {
    throw new Error("invalid JSON");
  }
}

/**
 * Fetch every league's scoreboard in parallel. One league failing becomes an
 * `ok: false` entry instead of failing the whole request.
 */
export async function fetchAllScoreboards(): Promise<LeagueFetchResult[]> {
  const ms = timeoutMs();
  const settled = await Promise.allSettled(
    LEAGUE_IDS.map((id) => fetchLeague(scoreboardUrl(LEAGUES[id]), ms)),
  );
  return settled.map((r, i): LeagueFetchResult => {
    const league = LEAGUE_IDS[i];
    if (r.status === "fulfilled") return { league, ok: true, data: r.value };
    const reason =
      r.reason instanceof Error ? r.reason.message : String(r.reason);
    return { league, ok: false, message: reason };
  });
}
