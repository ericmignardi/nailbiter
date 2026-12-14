import type { Game, LeagueConfig, ScoreBreakdown } from "../types";
import { effectiveRunLead } from "./baseball";
import { clamp01, elapsedFraction, isOvertime } from "./elapsed";
import { reasonsFor } from "./reasons";

// PRD §8, exactly:
//   raw   = 100 × Closeness × Lateness × Importance + OvertimeBonus
//   score = min(100, round(raw))
// Pure: no network, no clock.

export const OVERTIME_BONUS = 10;
export const IMPORTANCE = { regular: 1, post: 1.2, championship: 1.4 } as const;

export interface GameScore {
  score: number;
  breakdown: ScoreBreakdown;
  reasons: string[];
}

/**
 * Lead size in "possessions" (points ÷ possessionPoints). In baseball, runners
 * on base for a trailing team that is batting come off the lead first.
 */
export function possessions(
  game: Pick<Game, "status" | "home" | "away" | "baseball">,
  config: LeagueConfig,
): number {
  const lead =
    config.sport === "baseball"
      ? effectiveRunLead(game)
      : Math.abs(game.home.score - game.away.score);
  return lead / config.possessionPoints;
}

/**
 * 1 for a one-possession game or closer. Beyond that it falls in a straight
 * line to 0 at `allowed` possessions, where `allowed` shrinks from tolEarly to
 * tolLate as regulation runs out: an early lead is less decisive than a late one.
 */
export function closeness(
  poss: number,
  elapsed: number,
  config: LeagueConfig,
): number {
  if (poss <= 1) return 1;
  const allowed =
    config.tolEarly + (config.tolLate - config.tolEarly) * clamp01(elapsed);
  if (allowed <= 1) return 0;
  return clamp01(1 - (poss - 1) / (allowed - 1));
}

/** 0.3 at tip-off, 1 at the end of regulation, rising faster near the end. */
export const lateness = (elapsed: number) => 0.3 + 0.7 * clamp01(elapsed) ** 2;

export function importance(
  game: Pick<Game, "seasonType" | "isChampionship">,
): number {
  if (game.isChampionship) return IMPORTANCE.championship;
  if (game.seasonType === "post") return IMPORTANCE.post;
  return IMPORTANCE.regular;
}

export function scoreGame(game: Game, config: LeagueConfig): GameScore {
  const elapsed = elapsedFraction(game, config);
  const c = closeness(possessions(game, config), elapsed, config);
  const l = lateness(elapsed);
  const i = importance(game);
  const bonus = isOvertime(game, config) ? OVERTIME_BONUS : 0;
  const raw = 100 * c * l * i + bonus;

  const breakdown: ScoreBreakdown = {
    closeness: c,
    lateness: l,
    importance: i,
    overtimeBonus: bonus,
    raw,
  };
  return {
    score: Math.min(100, Math.round(raw)),
    breakdown,
    reasons: reasonsFor(game, config, breakdown),
  };
}
