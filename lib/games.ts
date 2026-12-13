import { loadDemoScoreboards } from "./demo";
import { adaptScoreboard } from "./espn/adapter";
import { fetchAllScoreboards, type LeagueFetchResult } from "./espn/fetch";
import { emptyCounts, LEAGUES } from "./leagues";
import type { Game, GamesResponse, LeagueError, NextGame } from "./types";

// Pipeline: source -> adapter -> (score -> rank, Phase 2) -> GamesResponse.
// Demo mode only swaps the source, so the demo exercises the real code.

export interface GetGamesOptions {
  demo?: boolean;
}

const isOnAir = (g: Game) => g.status === "live" || g.status === "break";

/** The earliest scheduled game across all leagues, for the "no live games" state. */
export function findNextGame(games: Game[]): NextGame | undefined {
  let next: Game | undefined;
  let nextTime = Number.POSITIVE_INFINITY;
  for (const g of games) {
    if (g.status !== "scheduled") continue;
    const t = Date.parse(g.startTime);
    if (Number.isFinite(t) && t < nextTime) {
      next = g;
      nextTime = t;
    }
  }
  if (!next) return undefined;
  return {
    league: next.league,
    label: `${next.away.shortName} @ ${next.home.shortName}`,
    startTime: next.startTime,
  };
}

/** Turn per-league source results into the API response. Pure: no I/O, no clock. */
export function buildGamesResponse(
  results: LeagueFetchResult[],
  mode: GamesResponse["mode"],
  generatedAt: string,
): GamesResponse {
  const all: Game[] = [];
  const errors: LeagueError[] = [];

  for (const r of results) {
    if (r.ok) all.push(...adaptScoreboard(r.data, r.league));
    else
      errors.push({
        league: r.league,
        message: `${LEAGUES[r.league].label} scores unavailable (${r.message})`,
      });
  }

  const games = all.filter(isOnAir);
  const counts = emptyCounts();
  for (const g of games) counts[g.league]++;

  return {
    mode,
    generatedAt,
    games,
    counts,
    nextGame: findNextGame(all),
    errors,
  };
}

export async function getRankedGames({
  demo = false,
}: GetGamesOptions = {}): Promise<GamesResponse> {
  const results = demo
    ? await loadDemoScoreboards()
    : await fetchAllScoreboards();
  return buildGamesResponse(
    results,
    demo ? "demo" : "live",
    new Date().toISOString(),
  );
}
