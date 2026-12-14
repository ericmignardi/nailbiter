import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import type { LeagueId } from "@/lib/types";

export const FIXTURES = path.join(process.cwd(), "fixtures");

export function readFixture(rel: string): unknown {
  return JSON.parse(readFileSync(path.join(FIXTURES, rel), "utf8"));
}

/** Every captured scoreboard in fixtures/espn and fixtures/demo, with its league. */
export function allFixtureFiles(): { rel: string; league: LeagueId }[] {
  const out: { rel: string; league: LeagueId }[] = [];
  for (const dir of ["espn", "demo"]) {
    for (const file of readdirSync(path.join(FIXTURES, dir))) {
      const match = /^(nfl|nba|nhl|mlb|ncaaf|ncaam)[-.]/.exec(file);
      if (match && file.endsWith(".json")) {
        out.push({ rel: `${dir}/${file}`, league: match[1] as LeagueId });
      }
    }
  }
  return out;
}
