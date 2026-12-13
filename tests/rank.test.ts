import { describe, expect, it } from "vitest";
import { MAX_GAMES, rankGames } from "@/lib/scoring/rank";
import type { ScoredGame } from "@/lib/types";
import { scored } from "./scoring-helpers";

/** A ScoredGame with a hand-set breakdown, for ordering tests. */
function withRaw(
  id: string,
  raw: number,
  lateness = 0.5,
  status: ScoredGame["status"] = "live",
): ScoredGame {
  const g = scored({ id, status });
  return {
    ...g,
    score: Math.min(100, Math.round(raw)),
    breakdown: { ...g.breakdown, raw, lateness },
  };
}

const ids = (games: ScoredGame[]) => games.map((g) => g.id);

describe("rankGames", () => {
  it("sorts by raw score, highest first", () => {
    const ranked = rankGames([
      withRaw("a", 40),
      withRaw("b", 90),
      withRaw("c", 65),
    ]);
    expect(ids(ranked)).toEqual(["b", "c", "a"]);
  });

  it("orders games capped at 100 by their raw score", () => {
    const ranked = rankGames([withRaw("a", 104), withRaw("b", 112)]);
    expect(ranked.map((g) => g.score)).toEqual([100, 100]);
    expect(ids(ranked)).toEqual(["b", "a"]);
  });

  it("breaks ties by lateness, then by id", () => {
    const ranked = rankGames([
      withRaw("z", 50, 0.4),
      withRaw("y", 50, 0.9),
      withRaw("b", 50, 0.4),
    ]);
    expect(ids(ranked)).toEqual(["y", "b", "z"]);
  });

  it("keeps only live and break games", () => {
    const ranked = rankGames([
      withRaw("live", 50, 0.5, "live"),
      withRaw("break", 40, 0.5, "break"),
      withRaw("final", 99, 0.5, "final"),
      withRaw("scheduled", 99, 0.5, "scheduled"),
      withRaw("postponed", 99, 0.5, "postponed"),
    ]);
    expect(ids(ranked)).toEqual(["live", "break"]);
  });

  it(`caps the list at ${MAX_GAMES}`, () => {
    const many = Array.from({ length: 80 }, (_, i) => withRaw(`g${i}`, i));
    const ranked = rankGames(many);
    expect(ranked).toHaveLength(MAX_GAMES);
    expect(ranked[0].id).toBe("g79");
    expect(ranked.at(-1)?.id).toBe("g30");
  });

  it("does not modify its input", () => {
    const input = [withRaw("a", 1), withRaw("b", 2)];
    rankGames(input);
    expect(ids(input)).toEqual(["a", "b"]);
  });

  it("ranks real scenarios sensibly", () => {
    const ranked = rankGames([
      scored({
        id: "blowout",
        league: "nba",
        period: 4,
        clock: "3:00",
        home: 120,
        away: 95,
      }),
      scored({
        id: "otThriller",
        league: "nhl",
        period: 4,
        clock: "2:00",
        home: 2,
        away: 2,
      }),
      scored({ id: "earlyTie", league: "nfl", period: 1, clock: "10:00" }),
      scored({
        id: "lateClose",
        league: "nfl",
        period: 4,
        clock: "1:30",
        home: 24,
        away: 20,
      }),
    ]);
    expect(ids(ranked)).toEqual([
      "otThriller",
      "lateClose",
      "earlyTie",
      "blowout",
    ]);
  });
});
