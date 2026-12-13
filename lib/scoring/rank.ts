import type { ScoredGame } from "../types";

export const MAX_GAMES = 50;

const isOnAir = (g: ScoredGame) => g.status === "live" || g.status === "break";

/**
 * Keep live and break games, highest raw score first (so the displayed score
 * is also descending, and games capped at 100 still have an order), then the
 * later game first, then by id so the order is stable. Cap at 50.
 */
export function rankGames(games: ScoredGame[], max = MAX_GAMES): ScoredGame[] {
  return games
    .filter(isOnAir)
    .sort(
      (a, b) =>
        b.breakdown.raw - a.breakdown.raw ||
        b.breakdown.lateness - a.breakdown.lateness ||
        a.id.localeCompare(b.id),
    )
    .slice(0, max);
}
