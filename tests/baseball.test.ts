import { describe, expect, it } from "vitest";
import { adaptEvent, adaptScoreboard, inningHalf } from "@/lib/espn/adapter";
import type { EspnEvent, EspnSituation } from "@/lib/espn/espn-types";
import { gameStatusDisplay } from "@/lib/format";
import { LEAGUES } from "@/lib/leagues";
import {
  effectiveRunLead,
  inningLabel,
  outsPlayed,
} from "@/lib/scoring/baseball";
import { elapsedFraction } from "@/lib/scoring/elapsed";
import { scoreGame } from "@/lib/scoring/score";
import type { BaseballSituation, Game, InningHalf } from "@/lib/types";
import { readFixture } from "./helpers";

const MLB = LEAGUES.mlb;

interface Spec {
  half?: InningHalf;
  inning?: number;
  home?: number;
  away?: number;
  outs?: number;
  /** Bases occupied, e.g. "1-3" or "123". */
  on?: string;
  seasonType?: Game["seasonType"];
  isChampionship?: boolean;
}

function mlbGame(spec: Spec = {}): Game {
  const half = spec.half ?? "top";
  const on = spec.on ?? "";
  const baseball: BaseballSituation = {
    half,
    outs: spec.outs ?? 0,
    onFirst: on.includes("1"),
    onSecond: on.includes("2"),
    onThird: on.includes("3"),
  };
  const team = (abbr: string, score: number) => ({
    id: abbr,
    abbr,
    shortName: abbr,
    score,
  });
  return {
    id: "g",
    league: "mlb",
    status: half === "middle" || half === "end" ? "break" : "live",
    period: spec.inning ?? 1,
    clockSeconds: 0,
    displayClock: "0:00",
    statusDetail: "",
    home: team("HOM", spec.home ?? 0),
    away: team("AWY", spec.away ?? 0),
    seasonType: spec.seasonType ?? "regular",
    isChampionship: spec.isChampionship ?? false,
    broadcasts: [],
    startTime: "2026-09-15T23:05:00.000Z",
    baseball,
  };
}

const score = (spec: Spec) => scoreGame(mlbGame(spec), MLB);

describe("baseball elapsed time", () => {
  it.each<[InningHalf, number, number, number]>([
    ["top", 1, 0, 0],
    ["top", 1, 2, 2],
    ["middle", 1, 3, 3],
    ["bottom", 1, 1, 4],
    ["end", 1, 0, 6],
    ["middle", 7, 0, 39],
    ["bottom", 9, 2, 53],
  ])("%s %i with %i outs = %i outs played", (half, inning, outs, played) => {
    expect(outsPlayed(mlbGame({ half, inning, outs }))).toBe(played);
  });

  it("is outs played over 54, and 1 in extra innings", () => {
    expect(elapsedFraction(mlbGame({ half: "middle", inning: 5 }), MLB)).toBe(
      27 / 54,
    );
    expect(elapsedFraction(mlbGame({ half: "end", inning: 9 }), MLB)).toBe(1);
    expect(elapsedFraction(mlbGame({ half: "top", inning: 10 }), MLB)).toBe(1);
  });

  it("falls back to the start of the inning when the half is unknown", () => {
    const g = { ...mlbGame({ inning: 4 }), baseball: undefined };
    expect(outsPlayed(g)).toBe(18);
  });
});

describe("runners on base", () => {
  it("come off the lead when the trailing team is batting", () => {
    // Home leads 5–2, away batting in the top half with two on.
    expect(
      effectiveRunLead(mlbGame({ half: "top", home: 5, away: 2, on: "12" })),
    ).toBe(1);
    // Bases loaded, down 3: the tying run is on base.
    expect(
      effectiveRunLead(
        mlbGame({ half: "bottom", home: 2, away: 5, on: "123" }),
      ),
    ).toBe(0);
  });

  it("don't count for the leading team, or between half-innings", () => {
    expect(
      effectiveRunLead(
        mlbGame({ half: "bottom", home: 5, away: 2, on: "123" }),
      ),
    ).toBe(3);
    expect(
      effectiveRunLead(mlbGame({ half: "middle", home: 5, away: 2 })),
    ).toBe(3);
  });
});

describe("baseball scoring sanity checks", () => {
  it("a tie in the bottom of the 9th with 2 outs is a nailbiter", () => {
    expect(
      score({ half: "bottom", inning: 9, outs: 2, home: 3, away: 3 }).score,
    ).toBeGreaterThanOrEqual(90);
  });

  it("a 1-run game scores higher in the 9th than in the 3rd", () => {
    const late = score({ half: "top", inning: 9, home: 2, away: 1 });
    const early = score({ half: "top", inning: 3, home: 2, away: 1 });
    expect(late.score).toBeGreaterThan(early.score);
  });

  it("the bases loaded turn a 3-run 9th-inning lead into a 1-run game", () => {
    const base = {
      half: "bottom",
      inning: 9,
      outs: 2,
      home: 2,
      away: 5,
    } as const;
    const empty = score(base);
    const loaded = score({ ...base, on: "123" });
    expect(empty.breakdown.closeness).toBeLessThan(0.1);
    expect(loaded.breakdown.closeness).toBe(1);
    expect(loaded.score).toBeGreaterThan(90);
  });

  it("an early lead is more forgiving than the same lead late", () => {
    const early = score({ half: "top", inning: 2, home: 3, away: 0 });
    const late = score({ half: "top", inning: 9, home: 3, away: 0 });
    expect(early.breakdown.closeness).toBeGreaterThan(late.breakdown.closeness);
  });

  it("extra innings get the bonus, and the score never tops 100", () => {
    const s = score({ half: "bottom", inning: 11, home: 4, away: 4, on: "2" });
    expect(s.breakdown.overtimeBonus).toBe(10);
    expect(s.score).toBe(100);
  });

  it("the World Series counts as a championship", () => {
    const spec = { half: "top", inning: 6, home: 3, away: 2 } as const;
    expect(
      score({ ...spec, seasonType: "post", isChampionship: true }).breakdown
        .importance,
    ).toBe(1.4);
  });
});

describe("baseball reasons", () => {
  const reasons = (spec: Spec) => score(spec).reasons;

  it("names the tying run on base or at the plate", () => {
    expect(
      reasons({
        half: "bottom",
        inning: 9,
        outs: 2,
        home: 2,
        away: 5,
        on: "123",
      })[0],
    ).toBe("Tying run on base");
    expect(
      reasons({
        half: "bottom",
        inning: 9,
        outs: 2,
        home: 2,
        away: 5,
        on: "12",
      })[0],
    ).toBe("Tying run at the plate");
  });

  it("uses runs, the inning, and outs once it's late", () => {
    expect(reasons({ half: "top", inning: 3, home: 1, away: 0 })).toEqual([
      "One-run game",
      "Top 3rd",
    ]);
    expect(
      reasons({ half: "bottom", inning: 9, outs: 1, home: 4, away: 6 }),
    ).toEqual(["Two-run game", "Bottom 9th · 1 out"]);
    expect(reasons({ half: "middle", inning: 7, home: 2, away: 2 })).toEqual([
      "Tied",
      "Middle of 7th",
    ]);
    expect(reasons({ half: "top", inning: 4, home: 8, away: 1 })[0]).toBe(
      "7-run lead",
    );
  });

  it("calls out extra innings", () => {
    expect(
      reasons({
        half: "bottom",
        inning: 10,
        home: 4,
        away: 4,
        seasonType: "post",
      }),
    ).toEqual(["Tied", "Playoff", "Extra innings · Bot 10th"]);
  });
});

describe("baseball status tag", () => {
  it("shows the half, inning and outs", () => {
    expect(
      gameStatusDisplay(mlbGame({ half: "top", inning: 7, outs: 2 })),
    ).toEqual({
      tag: "LIVE",
      kind: "live",
      clock: "TOP 7TH · 2 OUT",
      spoken: "Top 7th, 2 outs",
    });
  });

  it("shows breaks between halves", () => {
    expect(gameStatusDisplay(mlbGame({ half: "middle", inning: 7 }))).toEqual({
      tag: "MID 7TH",
      kind: "break",
      spoken: "Middle of 7th",
    });
  });

  it("marks extra innings", () => {
    expect(
      gameStatusDisplay(mlbGame({ half: "bottom", inning: 10, outs: 1 })),
    ).toMatchObject({
      tag: "EXTRAS",
      kind: "overtime",
      clock: "BOT 10TH · 1 OUT",
    });
  });

  it("labels the inning alone when the half is unknown", () => {
    expect(inningLabel({ period: 4 })).toBe("4th");
  });
});

describe("baseball adapter", () => {
  function espnEvent(
    shortDetail: string,
    situation?: EspnSituation,
    period = 7,
  ): EspnEvent {
    const status = {
      clock: 0,
      displayClock: "0:00",
      period,
      type: { name: "STATUS_IN_PROGRESS", state: "in", shortDetail },
    };
    return {
      id: "401",
      season: { type: 2 },
      status,
      competitions: [
        {
          date: "2026-09-15T23:05Z",
          status,
          situation,
          competitors: [
            {
              homeAway: "home",
              score: "3",
              team: { id: "1", abbreviation: "NYY" },
            },
            {
              homeAway: "away",
              score: "2",
              team: { id: "2", abbreviation: "BOS" },
            },
          ],
        },
      ],
    };
  }

  it.each<[string, InningHalf | null]>([
    ["Top 7th", "top"],
    ["Bot 7th", "bottom"],
    ["Bottom 7th", "bottom"],
    ["Mid 7th", "middle"],
    ["Middle 7th", "middle"],
    ["End 7th", "end"],
    ["Final", null],
    ["Delayed", null],
  ])("reads %s as %s", (shortDetail, half) => {
    expect(inningHalf({ type: { shortDetail } })).toBe(half);
  });

  it("reads outs and runners while a side is batting", () => {
    const g = adaptEvent(
      espnEvent("Bot 7th", { outs: 2, onFirst: true, onThird: true }),
      "mlb",
    );
    expect(g?.status).toBe("live");
    expect(g?.baseball).toEqual({
      half: "bottom",
      outs: 2,
      onFirst: true,
      onSecond: false,
      onThird: true,
    });
  });

  it("turns the middle and end of an inning into a break, with nobody on", () => {
    const g = adaptEvent(
      espnEvent("Mid 7th", { outs: 3, onFirst: true }),
      "mlb",
    );
    expect(g?.status).toBe("break");
    expect(g?.baseball).toEqual({
      half: "middle",
      outs: 0,
      onFirst: false,
      onSecond: false,
      onThird: false,
    });
  });

  it("leaves other sports and unreadable halves alone", () => {
    expect(adaptEvent(espnEvent("Top 7th"), "nba")?.baseball).toBeUndefined();
    const g = adaptEvent(espnEvent("Delayed"), "mlb");
    expect(g?.status).toBe("live");
    expect(g?.baseball).toBeUndefined();
  });

  it("clamps junk outs", () => {
    const g = adaptEvent(espnEvent("Top 2nd", { outs: 7 }), "mlb");
    expect(g?.baseball?.outs).toBe(3);
  });

  it("the demo slate has batting, break and extra-inning games", () => {
    const games = adaptScoreboard(readFixture("demo/mlb.json"), "mlb");
    const halves = new Set(games.map((g) => g.baseball?.half));
    expect(halves).toEqual(
      new Set(["top", "middle", "bottom", "end", undefined]),
    );
    expect(games.some((g) => g.period > MLB.periods)).toBe(true);
  });
});
