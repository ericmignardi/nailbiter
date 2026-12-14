import type { Game, LeagueConfig, LeagueId, ScoreBreakdown } from "../types";
import { inningLabel, outsText, trailingRunners } from "./baseball";
import { isOvertime } from "./elapsed";

// Breakdown -> short human strings, one per part of the score, in the order
// closeness · time · importance · overtime. Built from the same numbers as the
// score, so the two can't disagree.

export const MAX_REASONS = 4;
/** Above this lateness the time reason includes the clock ("2:14 left"). */
export const LATE_GAME = 0.8;

const ordinal = (n: number) => {
  const suffix = n === 1 ? "st" : n === 2 ? "nd" : n === 3 ? "rd" : "th";
  return `${n}${suffix}`;
};

const NUMBER_WORDS = ["", "One", "Two"];
/** College postseason includes bowls and the NIT, so "Playoff" would overstate it. */
const COLLEGE = new Set<LeagueId>(["ncaaf", "ncaam"]);

function closenessReason(game: Game, config: LeagueConfig): string {
  const margin = Math.abs(game.home.score - game.away.score);
  if (margin === 0) return "Tied";
  if (config.sport === "baseball") return runReason(game, margin);
  const hockey = config.sport === "hockey";
  const unit = hockey ? "goal" : "point";
  const poss = Math.ceil(margin / config.possessionPoints);
  if (!hockey && poss <= 2) return `${NUMBER_WORDS[poss]}-possession game`;
  if (hockey && margin <= 2) return `${NUMBER_WORDS[margin]}-goal game`;
  return `${margin}-${unit} lead`;
}

/** "Tying run on base", "Tying run at the plate", "One-run game", "4-run lead". */
function runReason(game: Game, margin: number): string {
  const runners = trailingRunners(game);
  if (runners > 0 && margin <= runners) return "Tying run on base";
  if (runners > 0 && margin === runners + 1) return "Tying run at the plate";
  if (margin <= 2) return `${NUMBER_WORDS[margin]}-run game`;
  return `${margin}-run lead`;
}

/** "Middle of 7th", "Bottom 9th · 2 outs" once it's late. */
function inningReason(game: Game, b: ScoreBreakdown): string {
  const name = inningLabel(game, "long");
  const s = game.baseball;
  if (!s || game.status !== "live" || b.lateness <= LATE_GAME) return name;
  return s.half === "top" || s.half === "bottom"
    ? `${name} · ${outsText(s.outs)}`
    : name;
}

/** "4th qtr", "2nd half", "3rd period". */
function periodName(period: number, config: LeagueConfig): string {
  if (config.sport === "hockey") return `${ordinal(period)} period`;
  if (config.periods === 2) return `${ordinal(period)} half`;
  return `${ordinal(period)} qtr`;
}

function breakName(period: number, config: LeagueConfig): string {
  if (config.sport !== "hockey" && period * 2 === config.periods)
    return "Halftime";
  if (period === config.periods) return "End of regulation";
  return `End of ${ordinal(period)}`;
}

function clockText(game: Game): string {
  if (game.displayClock) return game.displayClock;
  const s = Math.max(0, Math.round(game.clockSeconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

function overtimeName(period: number, config: LeagueConfig): string {
  const n = period - config.periods;
  if (n === 1) return "Overtime";
  if (n === 2) return "Double overtime";
  if (n === 3) return "Triple overtime";
  return config.periodLabel(period);
}

/** Undefined in overtime: the overtime reason carries the clock instead. */
function timeReason(
  game: Game,
  config: LeagueConfig,
  b: ScoreBreakdown,
): string | undefined {
  if (isOvertime(game, config)) return undefined;
  if (config.sport === "baseball") return inningReason(game, b);
  if (game.status === "break") return breakName(game.period, config);
  const name = periodName(Math.max(1, game.period), config);
  return b.lateness > LATE_GAME ? `${name} · ${clockText(game)} left` : name;
}

function importanceReason(
  config: LeagueConfig,
  b: ScoreBreakdown,
): string | undefined {
  if (b.importance >= 1.4) return "Championship";
  if (b.importance > 1)
    return COLLEGE.has(config.id) ? "Postseason" : "Playoff";
  return undefined;
}

function overtimeReason(
  game: Game,
  config: LeagueConfig,
  b: ScoreBreakdown,
): string | undefined {
  if (b.overtimeBonus <= 0) return undefined;
  if (config.sport === "baseball")
    return `Extra innings · ${inningLabel(game, "short")}`;
  const name = overtimeName(game.period, config);
  return game.status === "live" ? `${name} · ${clockText(game)} left` : name;
}

export function reasonsFor(
  game: Game,
  config: LeagueConfig,
  breakdown: ScoreBreakdown,
): string[] {
  return [
    closenessReason(game, config),
    timeReason(game, config, breakdown),
    importanceReason(config, breakdown),
    overtimeReason(game, config, breakdown),
  ]
    .filter((r): r is string => Boolean(r))
    .slice(0, MAX_REASONS);
}
