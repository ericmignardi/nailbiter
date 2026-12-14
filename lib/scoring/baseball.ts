import type { BaseballSituation, Game } from "../types";

// Baseball has no clock. These helpers turn inning, outs and runners into the
// same inputs the other sports get from the clock. Pure.

/** Three outs a side. */
export const OUTS_PER_INNING = 6;

const ordinal = (n: number) => {
  const suffix = n === 1 ? "st" : n === 2 ? "nd" : n === 3 ? "rd" : "th";
  return `${n}${suffix}`;
};

/** Outs recorded so far in the game, counting both teams. */
export function outsPlayed(game: Pick<Game, "period" | "baseball">): number {
  if (game.period < 1) return 0;
  const base = (game.period - 1) * OUTS_PER_INNING;
  const s = game.baseball;
  if (!s) return base;
  const outs = Math.min(3, Math.max(0, s.outs));
  switch (s.half) {
    case "top":
      return base + outs;
    case "middle":
      return base + 3;
    case "bottom":
      return base + 3 + outs;
    case "end":
      return base + OUTS_PER_INNING;
  }
}

export const runnersOn = (s: BaseballSituation) =>
  Number(s.onFirst) + Number(s.onSecond) + Number(s.onThird);

/**
 * Runners on base for the batting team, when that team is behind. Each one is
 * a run that a single swing can bring home, so they count against the lead.
 * 0 between half-innings, when nobody is batting.
 */
export function trailingRunners(
  game: Pick<Game, "status" | "home" | "away" | "baseball">,
): number {
  const s = game.baseball;
  if (!s || game.status !== "live") return 0;
  if (s.half !== "top" && s.half !== "bottom") return 0;
  const [batting, fielding] =
    s.half === "top" ? [game.away, game.home] : [game.home, game.away];
  return batting.score < fielding.score ? runnersOn(s) : 0;
}

/** Lead in runs after taking off the trailing team's runners. Never negative. */
export function effectiveRunLead(
  game: Pick<Game, "status" | "home" | "away" | "baseball">,
): number {
  const margin = Math.abs(game.home.score - game.away.score);
  return Math.max(0, margin - trailingRunners(game));
}

const HALF_WORDS = {
  top: { short: "Top", long: "Top" },
  bottom: { short: "Bot", long: "Bottom" },
  middle: { short: "Mid", long: "Middle" },
  end: { short: "End", long: "End" },
} as const;

/**
 * "Top 7th", "Bot 9th", "Mid 7th" (short) or "Bottom 9th", "Middle of 7th"
 * (long). Just "7th" when the half isn't known.
 */
export function inningLabel(
  game: Pick<Game, "period" | "baseball">,
  style: "short" | "long" = "short",
): string {
  const inning = ordinal(Math.max(1, game.period));
  const half = game.baseball?.half;
  if (!half) return inning;
  const word = HALF_WORDS[half][style];
  const of = style === "long" && (half === "middle" || half === "end");
  return of ? `${word} of ${inning}` : `${word} ${inning}`;
}

/** "0 outs", "1 out", "2 outs". */
export const outsText = (outs: number) => `${outs} out${outs === 1 ? "" : "s"}`;
