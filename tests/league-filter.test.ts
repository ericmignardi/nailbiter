import { describe, expect, it } from "vitest";
import {
  normalizeLeagues,
  parseLeaguesCookie,
  sameSelection,
  serializeLeaguesCookie,
} from "@/lib/league-filter";

describe("league filter cookie", () => {
  it("round-trips a selection", () => {
    const value = serializeLeaguesCookie(["nba", "ncaam"]);
    expect(value).toBe("nba.ncaam");
    expect(parseLeaguesCookie(value)).toEqual(["nba", "ncaam"]);
  });

  it("treats a missing or empty cookie as All", () => {
    expect(parseLeaguesCookie(undefined)).toEqual([]);
    expect(parseLeaguesCookie("")).toEqual([]);
  });

  it("drops unknown ids and puts the rest in display order", () => {
    expect(parseLeaguesCookie("ncaam.wnba.mlb.nfl.<script>")).toEqual([
      "nfl",
      "mlb",
      "ncaam",
    ]);
  });

  it("collapses every league to All", () => {
    expect(parseLeaguesCookie("nfl.nba.nhl.mlb.ncaaf.ncaam")).toEqual([]);
  });
});

describe("normalizeLeagues", () => {
  it("ignores anything that isn't an array", () => {
    expect(normalizeLeagues("nfl")).toEqual([]);
    expect(normalizeLeagues(null)).toEqual([]);
    expect(normalizeLeagues({ 0: "nfl" })).toEqual([]);
  });
});

describe("sameSelection", () => {
  it("compares in order", () => {
    expect(sameSelection(["nfl", "nba"], ["nfl", "nba"])).toBe(true);
    expect(sameSelection(["nfl"], ["nfl", "nba"])).toBe(false);
    expect(sameSelection([], [])).toBe(true);
  });
});
