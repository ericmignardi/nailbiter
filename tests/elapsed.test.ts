import { describe, expect, it } from "vitest";
import { LEAGUES } from "@/lib/leagues";
import { elapsedFraction, isOvertime } from "@/lib/scoring/elapsed";
import type { LeagueId } from "@/lib/types";
import { game, type GameSpec } from "./scoring-helpers";

const elapsed = (league: LeagueId, spec: GameSpec) =>
  elapsedFraction(game({ league, ...spec }), LEAGUES[league]);

describe("elapsedFraction", () => {
  it.each([
    // league, period, clock, expected
    ["nfl", 1, "15:00", 0],
    ["nfl", 2, "0:00", 0.5],
    ["nfl", 4, "1:00", 3540 / 3600],
    ["ncaaf", 3, "7:30", 0.625],
    ["nba", 1, "6:00", 0.125],
    ["nba", 4, "2:00", 2760 / 2880],
    ["ncaam", 1, "10:00", 0.25],
    ["ncaam", 2, "0:45", 2355 / 2400],
    ["nhl", 2, "10:00", 0.5],
    ["nhl", 3, "0:00", 1],
  ] as const)("%s period %i with %s left", (league, period, clock, want) => {
    expect(elapsed(league, { period, clock })).toBeCloseTo(want, 10);
  });

  it("counts overtime as the whole of regulation", () => {
    expect(elapsed("nfl", { period: 5, clock: "10:00" })).toBe(1);
    expect(elapsed("nba", { period: 7, clock: "5:00" })).toBe(1);
    expect(elapsed("nhl", { period: 4, clock: "4:59" })).toBe(1);
    expect(elapsed("ncaam", { period: 3, clock: "5:00" })).toBe(1);
  });

  it("uses completed periods ÷ total during a break", () => {
    // ESPN reports the period that just ended. The clock is ignored.
    expect(elapsed("nfl", { status: "break", period: 2 })).toBe(0.5);
    expect(elapsed("nba", { status: "break", period: 1, clock: "12:00" })).toBe(
      0.25,
    );
    expect(elapsed("ncaam", { status: "break", period: 1 })).toBe(0.5);
    expect(elapsed("nhl", { status: "break", period: 2 })).toBeCloseTo(2 / 3);
    expect(elapsed("nba", { status: "break", period: 4 })).toBe(1);
  });

  it("stays within 0–1 for odd data", () => {
    expect(elapsed("nba", { period: 0, clock: "12:00" })).toBe(0);
    // A clock longer than the period is treated as the full period.
    expect(elapsed("nba", { period: 1, clock: "99:00" })).toBe(0);
    expect(elapsed("nba", { period: 1, clock: "0:00" })).toBe(0.25);
  });
});

describe("isOvertime", () => {
  it("is true only past regulation", () => {
    expect(isOvertime({ period: 4 }, LEAGUES.nfl)).toBe(false);
    expect(isOvertime({ period: 5 }, LEAGUES.nfl)).toBe(true);
    expect(isOvertime({ period: 3 }, LEAGUES.nhl)).toBe(false);
    expect(isOvertime({ period: 4 }, LEAGUES.nhl)).toBe(true);
    expect(isOvertime({ period: 2 }, LEAGUES.ncaam)).toBe(false);
    expect(isOvertime({ period: 3 }, LEAGUES.ncaam)).toBe(true);
  });
});
