import { LEAGUE_IDS } from "./leagues";
import type { LeagueId } from "./types";

// The saved league filter, shared by the server render and the browser.
// localStorage ("nailbiter:leagues") is the browser's copy; a cookie mirrors
// it so the server can render the filtered list in the first HTML response.

export const FILTER_STORAGE_KEY = "nailbiter:leagues";
export const FILTER_COOKIE = "nailbiter-leagues";

/** Selected leagues. An empty list means "All". */
export type LeagueSelection = readonly LeagueId[];

/** Known league ids, in display order. Anything else is ignored. */
export function normalizeLeagues(value: unknown): LeagueSelection {
  if (!Array.isArray(value)) return [];
  const picked = LEAGUE_IDS.filter((id) => value.includes(id));
  // Every league picked is the same as "All".
  return picked.length === LEAGUE_IDS.length ? [] : picked;
}

/** Cookie value: "nfl.nba" (cookie-safe, no encoding needed). */
export function serializeLeaguesCookie(selection: LeagueSelection): string {
  return selection.join(".");
}

export function parseLeaguesCookie(value: string | undefined): LeagueSelection {
  return value ? normalizeLeagues(value.split(".")) : [];
}

export function sameSelection(a: LeagueSelection, b: LeagueSelection): boolean {
  return a.length === b.length && a.every((id, i) => id === b[i]);
}
