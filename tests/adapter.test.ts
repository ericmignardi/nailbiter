import { describe, expect, it } from "vitest";
import {
  adaptEvent,
  adaptScoreboard,
  espnLogoUrl,
  isChampionshipNote,
  mapStatus,
} from "@/lib/espn/adapter";
import type { EspnEvent, EspnStatus } from "@/lib/espn/espn-types";
import type { Game } from "@/lib/types";
import { allFixtureFiles, readFixture } from "./helpers";

const STATUSES = ["scheduled", "live", "break", "final", "postponed"];
const CAPTURE = "20261213-0503";

function byId(games: Game[], id: string): Game {
  const game = games.find((g) => g.id === id);
  if (!game) throw new Error(`game ${id} not found`);
  return game;
}

describe("adapter: every captured fixture", () => {
  const files = allFixtureFiles();

  it("finds captures for all 6 leagues", () => {
    const leagues = new Set(
      files.filter((f) => f.rel.startsWith("espn/")).map((f) => f.league),
    );
    expect([...leagues].sort()).toEqual([
      "mlb",
      "nba",
      "ncaaf",
      "ncaam",
      "nfl",
      "nhl",
    ]);
  });

  it.each(files)(
    "$rel adapts every event into a valid Game",
    ({ rel, league }) => {
      const json = readFixture(rel) as { events: unknown[] };
      const games = adaptScoreboard(json, league);
      expect(games).toHaveLength(json.events.length);
      for (const g of games) {
        expect(g.league).toBe(league);
        expect(STATUSES).toContain(g.status);
        expect(g.home.id).not.toBe(g.away.id);
        for (const team of [g.home, g.away]) {
          expect(team.abbr).toMatch(/\S/);
          expect(team.shortName).toMatch(/\S/);
          expect(Number.isFinite(team.score)).toBe(true);
          if (team.logoUrl)
            expect(team.logoUrl).toMatch(/^https:\/\/a\.espncdn\.com\//);
        }
        expect(Number.isInteger(g.period)).toBe(true);
        expect(g.clockSeconds).toBeGreaterThanOrEqual(0);
        expect(Number.isNaN(Date.parse(g.startTime))).toBe(false);
        expect(
          g.broadcasts.every((b) => typeof b === "string" && b.length > 0),
        ).toBe(true);
        if (g.espnUrl) expect(g.espnUrl).toMatch(/^https:\/\/www\.espn\.com\//);
      }
    },
  );
});

describe("adapter: real captures", () => {
  it("NFL: scheduled game with teams, records, network and link", () => {
    const games = adaptScoreboard(
      readFixture(`espn/nfl-${CAPTURE}.json`),
      "nfl",
    );
    expect(games.filter((g) => g.status === "scheduled")).toHaveLength(14);

    const g = byId(games, "401873119");
    expect(g).toMatchObject({
      status: "scheduled",
      period: 0,
      seasonType: "regular",
      isChampionship: false,
      broadcasts: ["Fox"],
      startTime: "2026-12-13T18:00:00.000Z",
      espnUrl:
        "https://www.espn.com/nfl/game/_/gameId/401873119/chiefs-bengals",
    });
    expect(g.home).toEqual({
      id: "4",
      abbr: "CIN",
      shortName: "Bengals",
      logoUrl:
        "https://a.espncdn.com/combiner/i?img=/i/teamlogos/nfl/500/scoreboard/cin.png&w=128&h=128",
      score: 0,
      record: "8-4",
    });
    expect(g.away).toMatchObject({
      abbr: "KC",
      shortName: "Chiefs",
      record: "9-3",
    });
  });

  it("NFL: final game keeps its score", () => {
    const g = byId(
      adaptScoreboard(readFixture(`espn/nfl-${CAPTURE}.json`), "nfl"),
      "401873109",
    );
    expect(g).toMatchObject({
      status: "final",
      period: 4,
      statusDetail: "Final",
    });
    expect([g.home.abbr, g.home.score, g.away.abbr, g.away.score]).toEqual([
      "NE",
      9,
      "MIN",
      10,
    ]);
  });

  it("NBA: final scores, national network first", () => {
    const g = byId(
      adaptScoreboard(readFixture(`espn/nba-${CAPTURE}.json`), "nba"),
      "401910090",
    );
    expect(g).toMatchObject({ status: "final", period: 4, clockSeconds: 0 });
    expect([g.home.abbr, g.home.score, g.home.record]).toEqual([
      "MEM",
      136,
      "17-9",
    ]);
    expect([g.away.abbr, g.away.score, g.away.record]).toEqual([
      "MIL",
      103,
      "5-21",
    ]);
    expect(g.broadcasts).toEqual(["NBA TV", "MyMi", "Bucks App"]);
  });

  it("NHL: ytd record (W-L-OTL), broadcasts reordered national first", () => {
    const games = adaptScoreboard(
      readFixture(`espn/nhl-${CAPTURE}.json`),
      "nhl",
    );
    const g = byId(games, "401892909");
    expect(g.home).toMatchObject({ abbr: "BOS", score: 3, record: "18-12-1" });
    expect(g.away).toMatchObject({ abbr: "NJ", score: 5 });
    expect(g.broadcasts).toEqual(["NHL Net", "MSGSN", "NESN"]);
  });

  it("NHL: overtime and shootout finals report the extra period", () => {
    const games = adaptScoreboard(
      readFixture(`espn/nhl-${CAPTURE}.json`),
      "nhl",
    );
    expect(byId(games, "401892913")).toMatchObject({
      status: "final",
      period: 4,
      statusDetail: "Final/OT",
    });
    expect(byId(games, "401892911")).toMatchObject({
      status: "final",
      period: 5,
      statusDetail: "Final/SO",
    });
  });

  it("NCAAF: bowl games are postseason, notes come through, title game is a championship", () => {
    const games = adaptScoreboard(
      readFixture(`espn/ncaaf-${CAPTURE}.json`),
      "ncaaf",
    );
    expect(games).toHaveLength(47);
    expect(games.every((g) => g.seasonType === "post")).toBe(true);

    const bowl = byId(games, "401874403");
    expect(bowl).toMatchObject({
      notes: "IS4S Salute to Veterans Bowl",
      isChampionship: false,
      broadcasts: ["ESPN"],
    });
    expect([bowl.home.shortName, bowl.away.shortName]).toEqual([
      "Tulsa",
      "Kennesaw St",
    ]);

    const title = games.filter((g) => g.isChampionship);
    expect(title).toHaveLength(1);
    expect(title[0].notes).toMatch(/National Championship/);
  });

  it("NCAAM: groups=50 returns the full D-I slate, OT finals report period 3", () => {
    const games = adaptScoreboard(
      readFixture(`espn/ncaam-${CAPTURE}.json`),
      "ncaam",
    );
    expect(games).toHaveLength(102);
    const g = byId(games, "401921888");
    expect([g.home.abbr, g.home.score, g.away.abbr, g.away.score]).toEqual([
      "ILL",
      115,
      "PSU",
      63,
    ]);
    expect(byId(games, "401906872")).toMatchObject({
      period: 3,
      statusDetail: "Final/OT",
    });
  });
});

describe("adapter: demo fixtures", () => {
  it.each(["nfl", "nba", "nhl", "mlb", "ncaaf", "ncaam"] as const)(
    "%s demo has on-air games",
    (league) => {
      const games = adaptScoreboard(readFixture(`demo/${league}.json`), league);
      const onAir = games.filter(
        (g) => g.status === "live" || g.status === "break",
      );
      expect(onAir.length).toBeGreaterThan(0);
    },
  );
});

// ESPN's in-game shapes, for states the morning capture didn't contain.
const status = (
  name: string,
  state: string,
  extra: Partial<EspnStatus> = {},
): EspnStatus => ({
  clock: 0,
  displayClock: "0:00",
  period: 2,
  ...extra,
  type: { name, state, shortDetail: extra.type?.shortDetail ?? name },
});

function event(
  overrides: Partial<EspnEvent> = {},
  compStatus?: EspnStatus,
): EspnEvent {
  return {
    id: "1",
    date: "2026-12-13T18:00Z",
    season: { type: 2 },
    links: [
      {
        rel: ["summary", "desktop", "event"],
        href: "https://www.espn.com/nba/game/_/gameId/1",
      },
    ],
    competitions: [
      {
        date: "2026-12-13T18:00Z",
        status:
          compStatus ??
          status("STATUS_IN_PROGRESS", "in", {
            clock: 134,
            displayClock: "2:14",
            period: 4,
          }),
        competitors: [
          {
            homeAway: "home",
            score: "101",
            team: { id: "10", abbreviation: "HOM", shortDisplayName: "Home" },
          },
          {
            homeAway: "away",
            score: "99",
            team: { id: "20", abbreviation: "AWY", shortDisplayName: "Away" },
          },
        ],
        broadcasts: [{ market: "national", names: ["ESPN", "ABC"] }],
      },
    ],
    ...overrides,
  };
}

describe("adapter: status mapping", () => {
  it.each([
    ["STATUS_IN_PROGRESS", "in", "live"],
    ["STATUS_HALFTIME", "in", "break"],
    ["STATUS_END_PERIOD", "in", "break"],
    ["STATUS_DELAYED", "in", "live"],
    ["STATUS_SCHEDULED", "pre", "scheduled"],
    ["STATUS_FINAL", "post", "final"],
    ["STATUS_POSTPONED", "pre", "postponed"],
    ["STATUS_POSTPONED", "post", "postponed"],
    ["STATUS_CANCELED", "post", "postponed"],
    ["STATUS_SUSPENDED", "in", "postponed"],
    ["STATUS_SOMETHING_NEW", "in", "live"],
  ])("%s (%s) -> %s", (name, state, expected) => {
    expect(mapStatus(status(name, state))).toBe(expected);
  });

  it("missing status is treated as scheduled", () => {
    expect(mapStatus(undefined)).toBe("scheduled");
  });

  it("live game: period, clock and detail", () => {
    const g = adaptEvent(
      event(
        {},
        status("STATUS_IN_PROGRESS", "in", {
          clock: 134,
          displayClock: "2:14",
          period: 4,
          type: { shortDetail: "2:14 - 4th" },
        }),
      ),
      "nba",
    );
    expect(g).toMatchObject({
      status: "live",
      period: 4,
      clockSeconds: 134,
      displayClock: "2:14",
      statusDetail: "2:14 - 4th",
      broadcasts: ["ESPN", "ABC"],
    });
    expect([g?.home.score, g?.away.score]).toEqual([101, 99]);
  });

  it("overtime keeps the period number past regulation", () => {
    const g = adaptEvent(
      event({}, status("STATUS_IN_PROGRESS", "in", { period: 5, clock: 150 })),
      "nba",
    );
    expect(g).toMatchObject({ status: "live", period: 5, clockSeconds: 150 });
  });

  it("falls back to the event-level status when the competition has none", () => {
    const e = event({ status: status("STATUS_HALFTIME", "in") });
    delete e.competitions![0].status;
    expect(adaptEvent(e, "nba")?.status).toBe("break");
  });
});

describe("adapter: messy input", () => {
  it("skips events without an id, competition or both teams", () => {
    expect(adaptEvent(event({ id: undefined }), "nba")).toBeNull();
    expect(adaptEvent(event({ competitions: [] }), "nba")).toBeNull();
    const oneTeam = event();
    oneTeam.competitions![0].competitors!.pop();
    expect(adaptEvent(oneTeam, "nba")).toBeNull();
  });

  it("adaptScoreboard ignores bad events and bad payloads instead of throwing", () => {
    expect(adaptScoreboard(null, "nba")).toEqual([]);
    expect(adaptScoreboard({ events: "nope" }, "nba")).toEqual([]);
    expect(
      adaptScoreboard(
        { events: [null, 7, event({ id: undefined }), event()] },
        "nba",
      ),
    ).toHaveLength(1);
  });

  it("fills safe defaults for missing optional fields", () => {
    const e = event({ links: undefined, season: undefined });
    const comp = e.competitions![0];
    comp.broadcasts = undefined;
    comp.status = { type: { state: "in", name: "STATUS_IN_PROGRESS" } };
    comp.competitors = [
      { homeAway: "home", score: "", team: { id: "10" } },
      { homeAway: "away", team: { id: "20", name: "Ducks" } },
    ];
    const g = adaptEvent(e, "nhl");
    expect(g).toMatchObject({
      status: "live",
      period: 0,
      clockSeconds: 0,
      displayClock: "",
      statusDetail: "",
      seasonType: "regular",
      broadcasts: [],
      espnUrl: undefined,
    });
    expect(g?.home).toMatchObject({
      abbr: "???",
      score: 0,
      logoUrl: undefined,
      record: undefined,
    });
    expect(g?.away).toMatchObject({
      abbr: "Ducks",
      shortName: "Ducks",
      score: 0,
    });
  });

  it("drops logo and game URLs that are not https on an ESPN host", () => {
    const e = event({
      links: [{ rel: ["summary", "desktop"], href: "javascript:alert(1)" }],
    });
    e.competitions![0].competitors![0].team!.logo =
      "http://a.espncdn.com/x.png";
    e.competitions![0].competitors![1].team!.logo =
      "https://evil.example/espncdn.com.png";
    const g = adaptEvent(e, "nba");
    expect(g?.espnUrl).toBeUndefined();
    expect(g?.home.logoUrl).toBeUndefined();
    expect(g?.away.logoUrl).toBeUndefined();
  });

  it("routes ESPN CDN logos through ESPN's resizer and leaves other ESPN URLs alone", () => {
    expect(
      espnLogoUrl("https://a.espncdn.com/i/teamlogos/ncaa/500/356.png"),
    ).toBe(
      "https://a.espncdn.com/combiner/i?img=/i/teamlogos/ncaa/500/356.png&w=128&h=128",
    );
    expect(
      espnLogoUrl("https://a.espncdn.com/guid/8f1a710b/logos/default.png"),
    ).toBe(
      "https://a.espncdn.com/combiner/i?img=/guid/8f1a710b/logos/default.png&w=128&h=128",
    );
    expect(espnLogoUrl("https://www.espn.com/logo.png")).toBe(
      "https://www.espn.com/logo.png",
    );
    expect(espnLogoUrl("http://a.espncdn.com/i/x.png")).toBeUndefined();
    expect(espnLogoUrl(undefined)).toBeUndefined();
  });

  it("dedupes broadcast names and maps season types", () => {
    const e = event({ season: { type: 3 } });
    e.competitions![0].broadcasts = [
      { market: "home", names: ["TNT", " ESPN "] },
      { market: "national", names: ["ESPN"] },
    ];
    const g = adaptEvent(e, "nba");
    expect(g?.broadcasts).toEqual(["ESPN", "TNT"]);
    expect(g?.seasonType).toBe("post");
    expect(adaptEvent(event({ season: { type: 1 } }), "nba")?.seasonType).toBe(
      "pre",
    );
  });
});

describe("championship notes", () => {
  it.each([
    ["Super Bowl LXI", true],
    ["NBA Finals - Game 7", true],
    ["Stanley Cup Final - Game 1", true],
    ["World Series - Game 2", true],
    ["ALCS - Game 3", false],
    ["Men's Basketball Championship - National Championship", true],
    ["Western Conference Finals - Game 2", false],
    ["FCS Championship - Semifinals", false],
    ["IS4S Salute to Veterans Bowl", false],
    [undefined, false],
  ])("%s -> %s", (note, expected) => {
    expect(isChampionshipNote(note)).toBe(expected);
  });
});
