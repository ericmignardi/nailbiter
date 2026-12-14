import type { LeagueConfig, LeagueId } from "./types";

// Every league number lives here. Scoring constants are the PRD §8 starting
// values and get tuned on a real game night in Phase 4.

const ordinal = (n: number) => {
  const suffix = n === 1 ? "st" : n === 2 ? "nd" : n === 3 ? "rd" : "th";
  return `${n}${suffix}`;
};

/** Label for a period past regulation: "OT", "2OT", "3OT". */
const overtime = (n: number, periods: number) => {
  const ot = n - periods;
  return ot === 1 ? "OT" : `${ot}OT`;
};

const quarters = (n: number) => (n <= 4 ? `Q${n}` : overtime(n, 4));

export const LEAGUE_IDS: readonly LeagueId[] = [
  "nfl",
  "nba",
  "nhl",
  "mlb",
  "ncaaf",
  "ncaam",
];

export const LEAGUES: Record<LeagueId, LeagueConfig> = {
  nfl: {
    id: "nfl",
    label: "NFL",
    sport: "football",
    espnPath: "football/nfl",
    periods: 4,
    periodSeconds: 15 * 60,
    possessionPoints: 8,
    tolEarly: 3,
    tolLate: 1.5,
    periodLabel: quarters,
  },
  nba: {
    id: "nba",
    label: "NBA",
    sport: "basketball",
    espnPath: "basketball/nba",
    periods: 4,
    periodSeconds: 12 * 60,
    possessionPoints: 3,
    tolEarly: 6,
    tolLate: 2.5,
    periodLabel: quarters,
  },
  nhl: {
    id: "nhl",
    label: "NHL",
    sport: "hockey",
    espnPath: "hockey/nhl",
    periods: 3,
    periodSeconds: 20 * 60,
    possessionPoints: 1,
    tolEarly: 3,
    tolLate: 2,
    periodLabel: (n) => (n <= 3 ? ordinal(n) : overtime(n, 3)),
  },
  mlb: {
    id: "mlb",
    label: "MLB",
    sport: "baseball",
    espnPath: "baseball/mlb",
    // No clock: time is counted in outs, 6 per inning (lib/scoring/elapsed.ts).
    periods: 9,
    periodSeconds: 0,
    // One "possession" is one run. Runners on base for a trailing team that is
    // batting shrink the lead (lib/scoring/baseball.ts), so a 3-run lead with
    // the bases loaded scores like a 1-run game: the tying run is at the plate.
    possessionPoints: 1,
    tolEarly: 6,
    tolLate: 3,
    // Extra innings are still "10th", "11th".
    periodLabel: ordinal,
  },
  ncaaf: {
    id: "ncaaf",
    label: "CFB",
    sport: "football",
    espnPath: "football/college-football",
    // groups=80 is FBS only. Without it ESPN mixes in FCS games (checked
    // 2026-12-13: 50 events by default vs 47 FBS). limit=300 guards against
    // truncation on full Saturday slates.
    query: "groups=80&limit=300",
    periods: 4,
    periodSeconds: 15 * 60,
    possessionPoints: 8,
    tolEarly: 3,
    tolLate: 1.5,
    periodLabel: quarters,
  },
  ncaam: {
    id: "ncaam",
    label: "CBB",
    sport: "basketball",
    espnPath: "basketball/mens-college-basketball",
    // groups=50 is all of Division I. Without it ESPN returns only featured /
    // Top 25 games (checked 2026-12-13: 14 events by default vs 102 with
    // groups=50). limit=300 guards against truncation on busy days.
    query: "groups=50&limit=300",
    periods: 2,
    periodSeconds: 20 * 60,
    possessionPoints: 3,
    tolEarly: 6,
    tolLate: 2.5,
    periodLabel: (n) => (n <= 2 ? ordinal(n) : overtime(n, 2)),
  },
};

/** Event note keywords that mark a championship game (importance ×1.4). */
export const CHAMPIONSHIP_KEYWORDS: readonly string[] = [
  "Super Bowl",
  "NBA Finals",
  "Stanley Cup Final",
  "World Series",
  "National Championship",
];

export function emptyCounts(): Record<LeagueId, number> {
  return { nfl: 0, nba: 0, nhl: 0, mlb: 0, ncaaf: 0, ncaam: 0 };
}
