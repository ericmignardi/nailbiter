import { LEAGUES } from "./leagues";
import { inningLabel, outsText } from "./scoring/baseball";
import type { Game, LeagueId } from "./types";

// Display helpers for the UI. Pure: the current time is always passed in.

export interface HeatLevel {
  /** 1 (cold) to 5 (nailbiter). */
  level: 1 | 2 | 3 | 4 | 5;
  label: string;
}

/** Heat bands from the design tokens: 0–24, 25–49, 50–69, 70–89, 90–100. */
export function heatLevel(score: number): HeatLevel {
  if (score >= 90) return { level: 5, label: "Nailbiter" };
  if (score >= 70) return { level: 4, label: "Heated" };
  if (score >= 50) return { level: 3, label: "Hot" };
  if (score >= 25) return { level: 2, label: "Warm" };
  return { level: 1, label: "Cold" };
}

/** Number of lit segments in a 10-segment heat meter. */
export const meterSegments = (score: number) =>
  Math.max(0, Math.min(10, Math.round(score / 10)));

const ordinal = (n: number) => {
  const suffix = n === 1 ? "st" : n === 2 ? "nd" : n === 3 ? "rd" : "th";
  return `${n}${suffix}`;
};

export interface GameStatusDisplay {
  /** The tag: "LIVE", "OT", "HALFTIME", "END 3RD". */
  tag: string;
  kind: "live" | "overtime" | "break";
  /** Period and clock beside the tag, e.g. "Q4 · 2:14". Absent during a break. */
  clock?: string;
  /** Plain words for screen readers: "4th quarter, 2:14 left". */
  spoken: string;
}

/** "TOP 7TH · 2 OUT" while batting, "MID 7TH" / "END 7TH" between halves. */
function baseballStatusDisplay(
  game: Pick<Game, "status" | "period" | "baseball">,
  overtime: boolean,
): GameStatusDisplay {
  const short = inningLabel(game, "short").toUpperCase();
  const long = inningLabel(game, "long");
  const s = game.baseball;
  if (game.status === "break" || s?.half === "middle" || s?.half === "end")
    return { tag: short, kind: "break", spoken: long };
  const clock = s ? `${short} · ${s.outs} OUT` : short;
  const spoken = s ? `${long}, ${outsText(s.outs)}` : long;
  if (overtime) return { tag: "EXTRAS", kind: "overtime", clock, spoken };
  return { tag: "LIVE", kind: "live", clock, spoken };
}

export function gameStatusDisplay(
  game: Pick<
    Game,
    "league" | "status" | "period" | "displayClock" | "baseball"
  >,
): GameStatusDisplay {
  const config = LEAGUES[game.league];
  if (config.sport === "baseball")
    return baseballStatusDisplay(game, game.period > config.periods);
  const period = Math.max(1, game.period);
  const overtime = period > config.periods;
  const periodLabel = config.periodLabel(period).toUpperCase();
  const clock = game.displayClock || "";

  if (game.status === "break") {
    const halftime = config.sport !== "hockey" && period * 2 === config.periods;
    if (halftime) return { tag: "HALFTIME", kind: "break", spoken: "Halftime" };
    const name = overtime ? periodLabel : ordinal(period).toUpperCase();
    return { tag: `END ${name}`, kind: "break", spoken: `End of ${name}` };
  }

  const withClock = clock ? `${periodLabel} · ${clock}` : periodLabel;
  const spoken = clock ? `${periodLabel}, ${clock} left` : periodLabel;
  if (overtime)
    return { tag: "OT", kind: "overtime", clock: withClock, spoken };
  return { tag: "LIVE", kind: "live", clock: withClock, spoken };
}

/** "8s ago", "3m ago", "2h ago". */
export function formatAgo(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000));
  if (s < 60) return `${s}s ago`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ago`;
  return `${Math.floor(m / 60)}h ago`;
}

/** "NHL", "NHL and CBB", "NFL, NHL and CBB". */
export function joinWords(words: string[]): string {
  if (words.length <= 1) return words.join("");
  return `${words.slice(0, -1).join(", ")} and ${words[words.length - 1]}`;
}

export const leagueLabel = (id: LeagueId) => LEAGUES[id].label;

/** "Tonight", "Tomorrow", or a weekday and date, relative to `now` in local time. */
export function dayLabel(start: Date, now: Date): string {
  const day = (d: Date) =>
    new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const diff = Math.round((day(start) - day(now)) / 86_400_000);
  if (diff <= 0) return start.getHours() >= 17 ? "Tonight" : "Today";
  if (diff === 1) return "Tomorrow";
  return start.toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

/** "7:30 PM" split into the time and the day period, in the viewer's time zone. */
export function timeParts(start: Date): { time: string; period: string } {
  const text = start.toLocaleTimeString(undefined, {
    hour: "numeric",
    minute: "2-digit",
  });
  const match = text.match(/^(.*?)\s*([AaPp]\.?\s?[Mm]\.?)$/);
  return match
    ? { time: match[1], period: match[2].toUpperCase() }
    : { time: text, period: "" };
}
