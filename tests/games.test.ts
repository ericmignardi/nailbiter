import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { adaptScoreboard } from "@/lib/espn/adapter";
import { scoreboardUrl } from "@/lib/espn/fetch";
import type { LeagueFetchResult } from "@/lib/espn/fetch";
import { buildGamesResponse, findNextGame, getRankedGames } from "@/lib/games";
import { LEAGUE_IDS, LEAGUES } from "@/lib/leagues";
import { readFixture } from "./helpers";

const NOW = "2026-12-13T10:00:00.000Z";

describe("buildGamesResponse", () => {
  it("keeps only live and break games, counts them, and lists per-league errors", () => {
    const results: LeagueFetchResult[] = [
      { league: "nfl", ok: true, data: readFixture("demo/nfl.json") },
      { league: "nba", ok: true, data: readFixture("demo/nba.json") },
      { league: "nhl", ok: false, message: "HTTP 500" },
      { league: "mlb", ok: true, data: readFixture("demo/mlb.json") },
      { league: "ncaaf", ok: true, data: readFixture("demo/ncaaf.json") },
      { league: "ncaam", ok: true, data: readFixture("demo/ncaam.json") },
    ];
    const res = buildGamesResponse(results, "demo", NOW);

    expect(res.mode).toBe("demo");
    expect(res.generatedAt).toBe(NOW);
    expect(res.games.length).toBeGreaterThan(0);
    expect(
      res.games.every((g) => g.status === "live" || g.status === "break"),
    ).toBe(true);
    expect(res.games.some((g) => g.league === "nhl")).toBe(false);
    expect(res.counts.nhl).toBe(0);
    for (const id of LEAGUE_IDS) {
      expect(res.counts[id]).toBe(
        res.games.filter((g) => g.league === id).length,
      );
    }
    expect(res.errors).toEqual([
      { league: "nhl", message: "NHL scores unavailable (HTTP 500)" },
    ]);
  });

  it("every league failing gives no games and 6 errors", () => {
    const results = LEAGUE_IDS.map((league): LeagueFetchResult => ({
      league,
      ok: false,
      message: "x",
    }));
    const res = buildGamesResponse(results, "live", NOW);
    expect(res.games).toEqual([]);
    expect(res.errors).toHaveLength(6);
    expect(res.nextGame).toBeUndefined();
  });
});

describe("findNextGame", () => {
  it("picks the earliest scheduled game across leagues", () => {
    const nfl = buildGamesResponse(
      [
        {
          league: "nfl",
          ok: true,
          data: readFixture("espn/nfl-20261213-0503.json"),
        },
      ],
      "live",
      NOW,
    );
    expect(nfl.games).toEqual([]);
    expect(nfl.nextGame).toMatchObject({
      league: "nfl",
      startTime: "2026-12-13T18:00:00.000Z",
    });
    expect(nfl.nextGame?.label).toMatch(/^\S.* @ \S/);
  });

  it("ignores live, final and unparseable start times", () => {
    expect(findNextGame([])).toBeUndefined();
    // The NBA demo has only live and final games.
    const nba = adaptScoreboard(readFixture("demo/nba.json"), "nba");
    expect(nba.some((g) => g.status === "scheduled")).toBe(false);
    expect(findNextGame(nba)).toBeUndefined();

    const [a, b] = nba;
    const games = [
      { ...a, status: "scheduled" as const, startTime: "" },
      {
        ...b,
        status: "scheduled" as const,
        startTime: "2026-12-14T00:00:00.000Z",
      },
    ];
    expect(findNextGame(games)?.startTime).toBe("2026-12-14T00:00:00.000Z");
  });
});

describe("getRankedGames (demo)", () => {
  it("runs the demo fixtures through the pipeline", async () => {
    const res = await getRankedGames({ demo: true });
    expect(res.mode).toBe("demo");
    expect(res.errors).toEqual([]);
    expect(res.games.length).toBeGreaterThan(10);
    for (const id of LEAGUE_IDS) expect(res.counts[id]).toBeGreaterThan(0);
    expect(res.nextGame).toBeDefined();
  });

  it("returns games sorted best first, each with a valid score and reasons", async () => {
    const { games } = await getRankedGames({ demo: true });
    for (const [i, g] of games.entries()) {
      expect(Number.isInteger(g.score)).toBe(true);
      expect(g.score).toBeGreaterThanOrEqual(0);
      expect(g.score).toBeLessThanOrEqual(100);
      expect(g.score).toBe(Math.min(100, Math.round(g.breakdown.raw)));
      expect(g.reasons.length).toBeGreaterThanOrEqual(1);
      expect(g.reasons.length).toBeLessThanOrEqual(4);
      const prev = games[i - 1];
      if (prev) {
        expect(prev.breakdown.raw).toBeGreaterThanOrEqual(g.breakdown.raw);
        expect(prev.score).toBeGreaterThanOrEqual(g.score);
      }
    }
    // The demo's overtime and late tied games should lead the list.
    expect(games[0].breakdown.overtimeBonus).toBe(10);
    expect(games.slice(0, 5).every((g) => g.score >= 85)).toBe(true);
  });
});

describe("capture script", () => {
  it("fetches the same URLs as lib/leagues.ts", () => {
    const script = readFileSync(
      path.join(process.cwd(), "scripts", "capture-fixtures.mjs"),
      "utf8",
    );
    for (const id of LEAGUE_IDS) {
      const pathAndQuery = scoreboardUrl(LEAGUES[id]).replace(
        "https://site.api.espn.com/apis/site/v2/sports/",
        "",
      );
      expect(script).toContain(`${id}: "${pathAndQuery}"`);
    }
  });
});
