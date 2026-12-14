import type { Game, LeagueConfig } from "../types";
import { OUTS_PER_INNING, outsPlayed } from "./baseball";

export const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

/** True once the period number is past regulation (OT, 2OT, shootout, extra innings). */
export const isOvertime = (game: Pick<Game, "period">, config: LeagueConfig) =>
  game.period > config.periods;

/**
 * Fraction of regulation played, 0–1. See PRD §8.
 * - Overtime counts as 1.
 * - During a break (halftime, intermission, end of a period) ESPN reports the
 *   period that just ended, so it's completed periods ÷ total periods.
 * - Otherwise it's whole periods played plus the part of the current one.
 * - Baseball has no clock, so it's outs recorded ÷ 54 (6 per inning × 9).
 */
export function elapsedFraction(
  game: Pick<Game, "status" | "period" | "clockSeconds" | "baseball">,
  config: LeagueConfig,
): number {
  const { periods, periodSeconds } = config;
  if (isOvertime(game, config)) return 1;
  if (game.period < 1) return 0;
  if (config.sport === "baseball")
    return clamp01(outsPlayed(game) / (periods * OUTS_PER_INNING));
  if (game.status === "break") return clamp01(game.period / periods);

  const left = Math.min(periodSeconds, Math.max(0, game.clockSeconds));
  const played = (game.period - 1) * periodSeconds + (periodSeconds - left);
  return clamp01(played / (periods * periodSeconds));
}
