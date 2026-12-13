import { scoreGame } from "@/lib/scoring/score";
import { LEAGUES } from "@/lib/leagues";
import type { Game, LeagueId, ScoredGame } from "@/lib/types";

let nextId = 1;

export interface GameSpec {
  league?: LeagueId;
  status?: Game["status"];
  period?: number;
  /** "m:ss" left in the period. */
  clock?: string;
  home?: number;
  away?: number;
  seasonType?: Game["seasonType"];
  isChampionship?: boolean;
  id?: string;
}

/** A minimal Game for scoring tests. */
export function game(spec: GameSpec = {}): Game {
  const [m, s] = (spec.clock ?? "0:00").split(":").map(Number);
  const id = spec.id ?? String(nextId++);
  const team = (abbr: string, score: number) => ({
    id: abbr,
    abbr,
    shortName: abbr,
    score,
  });
  return {
    id,
    league: spec.league ?? "nba",
    status: spec.status ?? "live",
    period: spec.period ?? 1,
    clockSeconds: m * 60 + s,
    displayClock: spec.clock ?? "0:00",
    statusDetail: "",
    home: team("HOM", spec.home ?? 0),
    away: team("AWY", spec.away ?? 0),
    seasonType: spec.seasonType ?? "regular",
    isChampionship: spec.isChampionship ?? false,
    broadcasts: [],
    startTime: "2026-12-13T00:00:00.000Z",
  };
}

export function scored(spec: GameSpec = {}): ScoredGame {
  const g = game(spec);
  return { ...g, ...scoreGame(g, LEAGUES[g.league]) };
}
