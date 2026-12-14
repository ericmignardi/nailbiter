import { afterEach, describe, expect, it, vi } from "vitest";
import {
  ALLOWED_URLS,
  fetchAllScoreboards,
  scoreboardUrl,
} from "@/lib/espn/fetch";
import { LEAGUES } from "@/lib/leagues";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("ESPN URL allowlist", () => {
  it("contains exactly the 6 league scoreboards, with full college slates", () => {
    expect([...ALLOWED_URLS].sort()).toEqual([
      "https://site.api.espn.com/apis/site/v2/sports/baseball/mlb/scoreboard",
      "https://site.api.espn.com/apis/site/v2/sports/basketball/mens-college-basketball/scoreboard?groups=50&limit=300",
      "https://site.api.espn.com/apis/site/v2/sports/basketball/nba/scoreboard",
      "https://site.api.espn.com/apis/site/v2/sports/football/college-football/scoreboard?groups=80&limit=300",
      "https://site.api.espn.com/apis/site/v2/sports/football/nfl/scoreboard",
      "https://site.api.espn.com/apis/site/v2/sports/hockey/nhl/scoreboard",
    ]);
  });
});

describe("fetchAllScoreboards", () => {
  it("one failing league becomes an error entry; the rest still load", async () => {
    const nhl = scoreboardUrl(LEAGUES.nhl);
    const fetchMock = vi.fn(async (url: string) =>
      url === nhl
        ? new Response("oops", { status: 500 })
        : Response.json({ events: [], url }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const results = await fetchAllScoreboards();

    expect(fetchMock).toHaveBeenCalledTimes(6);
    for (const [url] of fetchMock.mock.calls)
      expect(ALLOWED_URLS.has(url)).toBe(true);
    expect(results.map((r) => r.league)).toEqual([
      "nfl",
      "nba",
      "nhl",
      "mlb",
      "ncaaf",
      "ncaam",
    ]);
    expect(results.filter((r) => r.ok)).toHaveLength(5);
    expect(results[2]).toEqual({
      league: "nhl",
      ok: false,
      message: "HTTP 500",
    });
  });

  it("reports network errors, bad JSON and timeouts per league", async () => {
    vi.stubEnv("ESPN_TIMEOUT_MS", "50");
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string, init?: RequestInit) => {
        if (url.includes("/nfl/")) throw new TypeError("fetch failed");
        if (url.includes("/nba/"))
          return new Response("<html>", { status: 200 });
        if (url.includes("/nhl/")) {
          // Never resolves on its own: only the timeout signal ends it.
          return new Promise<Response>((_, reject) =>
            init?.signal?.addEventListener("abort", () =>
              reject(init.signal!.reason),
            ),
          );
        }
        return Response.json({ events: [] });
      }),
    );

    const results = await fetchAllScoreboards();
    const messages = Object.fromEntries(
      results.map((r) => [r.league, r.ok ? "ok" : r.message]),
    );
    expect(messages).toEqual({
      nfl: "network error",
      nba: "invalid JSON",
      nhl: "timed out after 50 ms",
      mlb: "ok",
      ncaaf: "ok",
      ncaam: "ok",
    });
  });
});
