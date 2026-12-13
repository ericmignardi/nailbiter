import { describe, expect, it } from "vitest";
import {
  dayLabel,
  formatAgo,
  gameStatusDisplay,
  heatLevel,
  joinWords,
  meterSegments,
} from "@/lib/format";
import { rankMoves } from "@/lib/rank-changes";
import type { Game } from "@/lib/types";

type StatusInput = Pick<Game, "league" | "status" | "period" | "displayClock">;
const status = (g: StatusInput) => gameStatusDisplay(g);

describe("heatLevel", () => {
  it.each([
    [0, 1, "Cold"],
    [24, 1, "Cold"],
    [25, 2, "Warm"],
    [49, 2, "Warm"],
    [50, 3, "Hot"],
    [69, 3, "Hot"],
    [70, 4, "Heated"],
    [89, 4, "Heated"],
    [90, 5, "Nailbiter"],
    [100, 5, "Nailbiter"],
  ])("%i is level %i (%s)", (score, level, label) => {
    expect(heatLevel(score)).toEqual({ level, label });
  });
});

describe("meterSegments", () => {
  it("lights one segment per 10 points, clamped to 0–10", () => {
    expect(meterSegments(0)).toBe(0);
    expect(meterSegments(4)).toBe(0);
    expect(meterSegments(48)).toBe(5);
    expect(meterSegments(94)).toBe(9);
    expect(meterSegments(100)).toBe(10);
    expect(meterSegments(140)).toBe(10);
  });
});

describe("gameStatusDisplay", () => {
  it("shows LIVE with period and clock", () => {
    expect(
      status({
        league: "nba",
        status: "live",
        period: 4,
        displayClock: "2:14",
      }),
    ).toMatchObject({
      tag: "LIVE",
      kind: "live",
      clock: "Q4 · 2:14",
    });
    expect(
      status({ league: "nhl", status: "live", period: 3, displayClock: "8:20" })
        .clock,
    ).toBe("3RD · 8:20");
    expect(
      status({
        league: "ncaam",
        status: "live",
        period: 2,
        displayClock: "9:10",
      }).clock,
    ).toBe("2ND · 9:10");
  });

  it("shows OT past regulation", () => {
    expect(
      status({
        league: "nhl",
        status: "live",
        period: 4,
        displayClock: "3:41",
      }),
    ).toMatchObject({
      tag: "OT",
      kind: "overtime",
      clock: "OT · 3:41",
    });
    expect(
      status({ league: "nba", status: "live", period: 6, displayClock: "1:00" })
        .clock,
    ).toBe("2OT · 1:00");
  });

  it("names breaks: halftime, end of a period, end of OT", () => {
    expect(
      status({
        league: "nfl",
        status: "break",
        period: 2,
        displayClock: "0:00",
      }),
    ).toEqual({
      tag: "HALFTIME",
      kind: "break",
      spoken: "Halftime",
    });
    expect(
      status({
        league: "ncaam",
        status: "break",
        period: 1,
        displayClock: "0:00",
      }).tag,
    ).toBe("HALFTIME");
    expect(
      status({
        league: "nba",
        status: "break",
        period: 3,
        displayClock: "0:00",
      }).tag,
    ).toBe("END 3RD");
    // Hockey has intermissions, not a halftime.
    expect(
      status({
        league: "nhl",
        status: "break",
        period: 2,
        displayClock: "0:00",
      }).tag,
    ).toBe("END 2ND");
    expect(
      status({
        league: "nhl",
        status: "break",
        period: 4,
        displayClock: "0:00",
      }).tag,
    ).toBe("END OT");
  });
});

describe("formatAgo", () => {
  it("uses seconds, then minutes, then hours, and never goes negative", () => {
    expect(formatAgo(-500)).toBe("0s ago");
    expect(formatAgo(12_400)).toBe("12s ago");
    expect(formatAgo(185_000)).toBe("3m ago");
    expect(formatAgo(2 * 3_600_000)).toBe("2h ago");
  });
});

describe("joinWords", () => {
  it("joins with commas and a final 'and'", () => {
    expect(joinWords([])).toBe("");
    expect(joinWords(["NHL"])).toBe("NHL");
    expect(joinWords(["NHL", "CBB"])).toBe("NHL and CBB");
    expect(joinWords(["NFL", "NHL", "CBB"])).toBe("NFL, NHL and CBB");
  });
});

describe("dayLabel", () => {
  const now = new Date(2026, 11, 13, 10, 0);
  it("says Tonight, Today or Tomorrow when it can", () => {
    expect(dayLabel(new Date(2026, 11, 13, 19, 30), now)).toBe("Tonight");
    expect(dayLabel(new Date(2026, 11, 13, 13, 0), now)).toBe("Today");
    expect(dayLabel(new Date(2026, 11, 14, 13, 0), now)).toBe("Tomorrow");
  });
  it("falls back to a date further out", () => {
    expect(dayLabel(new Date(2026, 11, 17, 19, 0), now)).not.toMatch(
      /Tonight|Today|Tomorrow/,
    );
  });
});

describe("rankMoves", () => {
  const ids = (...xs: string[]) => xs.map((id) => ({ id }));

  it("reports games that rose 2 or more places", () => {
    expect(rankMoves(ids("a", "b", "c", "d"), ids("d", "a", "b", "c"))).toEqual(
      { d: 3 },
    );
  });

  it("ignores rises of one place, drops, and new games", () => {
    expect(rankMoves(ids("a", "b", "c"), ids("b", "a", "c"))).toEqual({});
    expect(rankMoves(ids("a", "b"), ids("x", "y", "a", "b"))).toEqual({});
  });
});
