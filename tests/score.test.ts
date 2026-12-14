import { describe, expect, it } from "vitest";
import { LEAGUE_IDS, LEAGUES } from "@/lib/leagues";
import {
  closeness,
  IMPORTANCE,
  lateness,
  OVERTIME_BONUS,
  scoreGame,
} from "@/lib/scoring/score";
import { game, scored } from "./scoring-helpers";

describe("PRD §8 sanity checks", () => {
  it("1. a tied NFL game with 1:00 left beats a 20-point NBA game in the 2nd", () => {
    const nfl = scored({ league: "nfl", period: 4, clock: "1:00" });
    const nba = scored({
      league: "nba",
      period: 2,
      clock: "6:00",
      home: 60,
      away: 40,
    });
    expect(nfl.score).toBeGreaterThan(nba.score);
    expect(nfl.score).toBeGreaterThanOrEqual(95);
  });

  it("2. the same margin and time score higher in the postseason", () => {
    for (const league of LEAGUE_IDS) {
      const spec = { league, period: 2, clock: "5:00", home: 1, away: 0 };
      const regular = scored(spec);
      const post = scored({ ...spec, seasonType: "post" });
      expect(post.breakdown.raw).toBeGreaterThan(regular.breakdown.raw);
      expect(post.score).toBeGreaterThan(regular.score);
    }
  });

  it("3. a 1-goal NHL game in the 3rd beats a 3-goal NHL game in the 3rd", () => {
    for (const clock of ["19:00", "10:00", "1:00"]) {
      const close = scored({
        league: "nhl",
        period: 3,
        clock,
        home: 2,
        away: 1,
      });
      const wide = scored({
        league: "nhl",
        period: 3,
        clock,
        home: 4,
        away: 1,
      });
      expect(close.score).toBeGreaterThan(wide.score);
    }
  });

  it("4. a 10-point NBA lead is closer in the 1st quarter than with 2:00 left", () => {
    const early = scored({
      league: "nba",
      period: 1,
      clock: "6:00",
      home: 20,
      away: 10,
    });
    const late = scored({
      league: "nba",
      period: 4,
      clock: "2:00",
      home: 100,
      away: 90,
    });
    expect(early.breakdown.closeness).toBeGreaterThan(late.breakdown.closeness);
  });

  it("5. overtime always gets the bonus and the score never exceeds 100", () => {
    for (const league of LEAGUE_IDS) {
      const ot = LEAGUES[league].periods + 1;
      const tiedFinal = scored({
        league,
        period: ot,
        clock: "0:30",
        seasonType: "post",
        isChampionship: true,
      });
      expect(tiedFinal.breakdown.overtimeBonus).toBe(OVERTIME_BONUS);
      expect(tiedFinal.breakdown.raw).toBeGreaterThan(100);
      expect(tiedFinal.score).toBe(100);

      // Even a lopsided overtime game (bad data) still gets the bonus.
      const odd = scored({ league, period: ot, home: 50, away: 0 });
      expect(odd.breakdown.overtimeBonus).toBe(OVERTIME_BONUS);
      expect(odd.score).toBe(OVERTIME_BONUS);
    }
  });
});

describe("closeness", () => {
  const nba = LEAGUES.nba;

  it("is 1 for one possession or less", () => {
    expect(closeness(0, 0.5, nba)).toBe(1);
    expect(closeness(1, 0.99, nba)).toBe(1);
  });

  it("falls in a straight line to 0 at the allowed number of possessions", () => {
    // At tip-off allowed = tolEarly = 6.
    expect(closeness(3.5, 0, nba)).toBeCloseTo(0.5);
    expect(closeness(6, 0, nba)).toBe(0);
    // At the end allowed = tolLate = 2.5.
    expect(closeness(1.75, 1, nba)).toBeCloseTo(0.5);
    expect(closeness(2.5, 1, nba)).toBe(0);
    expect(closeness(40, 0.5, nba)).toBe(0);
  });

  it("returns 0, not NaN, if allowed is 1 or less", () => {
    const tight = { ...nba, tolEarly: 1, tolLate: 1 };
    expect(closeness(1.5, 0.5, tight)).toBe(0);
  });
});

describe("lateness", () => {
  it("runs from 0.3 to 1 as 0.3 + 0.7 × elapsed²", () => {
    expect(lateness(0)).toBeCloseTo(0.3);
    expect(lateness(0.5)).toBeCloseTo(0.475);
    expect(lateness(1)).toBe(1);
  });
});

describe("importance", () => {
  it("is ×1.0 regular, ×1.2 postseason, ×1.4 championship", () => {
    const base = { league: "nfl" as const, period: 4, clock: "5:00" };
    expect(scored(base).breakdown.importance).toBe(IMPORTANCE.regular);
    expect(scored({ ...base, seasonType: "pre" }).breakdown.importance).toBe(
      IMPORTANCE.regular,
    );
    expect(scored({ ...base, seasonType: "post" }).breakdown.importance).toBe(
      1.2,
    );
    expect(
      scored({ ...base, seasonType: "post", isChampionship: true }).breakdown
        .importance,
    ).toBe(1.4);
  });

  it("multiplies the closeness × lateness part, not the overtime bonus", () => {
    const base = { league: "nhl" as const, period: 3, clock: "10:00" };
    const r = scored(base).breakdown.raw;
    expect(scored({ ...base, seasonType: "post" }).breakdown.raw).toBeCloseTo(
      r * 1.2,
    );
    expect(scored({ ...base, isChampionship: true }).breakdown.raw).toBeCloseTo(
      r * 1.4,
    );
  });
});

describe("scoreGame", () => {
  it("follows raw = 100 × C × L × I + bonus and score = min(100, round(raw))", () => {
    const g = game({
      league: "nba",
      period: 3,
      clock: "6:00",
      home: 70,
      away: 62,
    });
    const { score, breakdown: b } = scoreGame(g, LEAGUES.nba);
    expect(b.raw).toBeCloseTo(
      100 * b.closeness * b.lateness * b.importance + b.overtimeBonus,
    );
    expect(score).toBe(Math.min(100, Math.round(b.raw)));
    expect(b.overtimeBonus).toBe(0);
  });

  it("does not depend on which team leads", () => {
    const a = scored({ league: "nfl", period: 3, home: 21, away: 10 });
    const b = scored({ league: "nfl", period: 3, home: 10, away: 21 });
    expect(a.breakdown).toEqual(b.breakdown);
  });

  it("keeps every part in range", () => {
    for (const league of LEAGUE_IDS) {
      for (let period = 1; period <= LEAGUES[league].periods + 2; period++) {
        for (const margin of [0, 1, 3, 7, 15, 40]) {
          const { score, breakdown: b } = scored({
            league,
            period,
            clock: "3:00",
            home: margin,
          });
          expect(b.closeness).toBeGreaterThanOrEqual(0);
          expect(b.closeness).toBeLessThanOrEqual(1);
          expect(b.lateness).toBeGreaterThanOrEqual(0.3);
          expect(b.lateness).toBeLessThanOrEqual(1);
          expect(score).toBeGreaterThanOrEqual(0);
          expect(score).toBeLessThanOrEqual(100);
          expect(Number.isInteger(score)).toBe(true);
        }
      }
    }
  });
});

describe("reasons", () => {
  const reasons = (spec: Parameters<typeof scored>[0]) => scored(spec).reasons;

  it("describes closeness", () => {
    expect(reasons({ league: "nba", home: 50, away: 50 })[0]).toBe("Tied");
    expect(reasons({ league: "nba", home: 53, away: 50 })[0]).toBe(
      "One-possession game",
    );
    expect(reasons({ league: "nfl", home: 14, away: 3 })[0]).toBe(
      "Two-possession game",
    );
    expect(reasons({ league: "nfl", home: 24, away: 3 })[0]).toBe(
      "21-point lead",
    );
    expect(reasons({ league: "nhl", home: 1, away: 0 })[0]).toBe(
      "One-goal game",
    );
    expect(reasons({ league: "nhl", home: 2, away: 0 })[0]).toBe(
      "Two-goal game",
    );
    expect(reasons({ league: "nhl", home: 4, away: 1 })[0]).toBe("3-goal lead");
  });

  it("describes the time, with the clock only late in the game", () => {
    expect(reasons({ league: "nfl", period: 4, clock: "2:14" })).toContain(
      "4th qtr · 2:14 left",
    );
    expect(reasons({ league: "nfl", period: 2, clock: "2:14" })).toContain(
      "2nd qtr",
    );
    expect(reasons({ league: "nhl", period: 3, clock: "15:00" })).toContain(
      "3rd period",
    );
    expect(reasons({ league: "ncaam", period: 2, clock: "1:12" })).toContain(
      "2nd half · 1:12 left",
    );
  });

  it("describes breaks", () => {
    expect(reasons({ league: "nfl", status: "break", period: 2 })).toContain(
      "Halftime",
    );
    expect(reasons({ league: "ncaam", status: "break", period: 1 })).toContain(
      "Halftime",
    );
    expect(reasons({ league: "nba", status: "break", period: 1 })).toContain(
      "End of 1st",
    );
    expect(reasons({ league: "nhl", status: "break", period: 2 })).toContain(
      "End of 2nd",
    );
    expect(reasons({ league: "nba", status: "break", period: 4 })).toContain(
      "End of regulation",
    );
  });

  it("describes importance and overtime", () => {
    expect(reasons({ league: "nba", seasonType: "post" })).toContain("Playoff");
    expect(reasons({ league: "ncaaf", seasonType: "post" })).toContain(
      "Postseason",
    );
    expect(
      reasons({ league: "nfl", seasonType: "post", isChampionship: true }),
    ).toContain("Championship");
    expect(reasons({ league: "nba", period: 5, clock: "2:30" })).toContain(
      "Overtime · 2:30 left",
    );
    expect(reasons({ league: "nhl", period: 5, clock: "3:00" })).toContain(
      "Double overtime · 3:00 left",
    );
  });

  it("gives 1–4 reasons that match the breakdown", () => {
    const all = scored({
      league: "nfl",
      period: 5,
      clock: "4:00",
      home: 20,
      away: 17,
      seasonType: "post",
      isChampionship: true,
    });
    expect(all.reasons).toEqual([
      "One-possession game",
      "Championship",
      "Overtime · 4:00 left",
    ]);

    for (const league of LEAGUE_IDS) {
      for (let period = 1; period <= LEAGUES[league].periods + 1; period++) {
        const g = scored({ league, period, clock: "1:00", home: 3 });
        expect(g.reasons.length).toBeGreaterThanOrEqual(1);
        expect(g.reasons.length).toBeLessThanOrEqual(4);
        const saysOt = g.reasons.some((r) => /vertime|Extra innings/.test(r));
        expect(saysOt).toBe(g.breakdown.overtimeBonus > 0);
        expect(g.reasons.includes("Playoff")).toBe(false);
      }
    }
  });
});
