// Shared data model. See docs/PRD.md §9.

export type LeagueId = "nfl" | "nba" | "nhl" | "ncaaf" | "ncaam";

export interface LeagueConfig {
  id: LeagueId;
  /** Short label for chips and badges: "NFL", "CFB", "CBB". */
  label: string;
  sport: "football" | "basketball" | "hockey";
  /** ESPN path segment, e.g. "football/nfl". */
  espnPath: string;
  /** Extra scoreboard query string, e.g. "groups=50&limit=300" for full D-I slates. */
  query?: string;
  periods: number;
  periodSeconds: number;
  /** Points that count as one "possession" when measuring closeness. */
  possessionPoints: number;
  /** Possessions a lead can be and still count as somewhat close, at the start of the game. */
  tolEarly: number;
  /** The same tolerance at the end of regulation. */
  tolLate: number;
  /** "Q4", "2nd", "OT", "2OT". */
  periodLabel: (n: number) => string;
}

export interface Team {
  id: string;
  abbr: string;
  shortName: string;
  logoUrl?: string;
  score: number;
  record?: string;
}

/** 'break' = halftime / intermission / end of a period. */
export type GameStatus = "scheduled" | "live" | "break" | "final" | "postponed";

export interface Game {
  id: string;
  league: LeagueId;
  status: GameStatus;
  period: number;
  /** Seconds left in the current period. */
  clockSeconds: number;
  displayClock: string;
  /** ESPN short detail, e.g. "2:14 - 4th". */
  statusDetail: string;
  home: Team;
  away: Team;
  seasonType: "pre" | "regular" | "post";
  isChampionship: boolean;
  /** e.g. "CFP Quarterfinal - Rose Bowl". */
  notes?: string;
  /** e.g. ["ESPN", "ABC"]. */
  broadcasts: string[];
  /** ISO 8601. */
  startTime: string;
  espnUrl?: string;
}

export interface ScoreBreakdown {
  closeness: number;
  lateness: number;
  importance: number;
  overtimeBonus: number;
  raw: number;
}

export interface ScoredGame extends Game {
  /** 0–100, displayed. */
  score: number;
  breakdown: ScoreBreakdown;
  reasons: string[];
}

export interface LeagueError {
  league: LeagueId;
  message: string;
}

export interface NextGame {
  league: LeagueId;
  /** "Lakers @ Celtics". */
  label: string;
  startTime: string;
}

export interface GamesResponse {
  mode: "live" | "demo";
  /** ISO 8601. */
  generatedAt: string;
  /** Live and break games only. Scored and ranked from Phase 2 on (ScoredGame[]). */
  games: Game[];
  counts: Record<LeagueId, number>;
  nextGame?: NextGame;
  errors: LeagueError[];
}
