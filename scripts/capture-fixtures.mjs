#!/usr/bin/env node
// Capture the current ESPN scoreboards for all 6 leagues.
//
//   npm run fixtures:capture             -> fixtures/espn/<league>-<YYYYMMDD-HHmm>.json
//   npm run fixtures:capture -- --demo   -> fixtures/demo/<league>.json (demo-mode data)
//   add --raw to keep the full response (by default heavy fields the app never
//   reads, such as leaders, stats and odds, are removed to keep the repo small)
//   add --only=mlb (or --only=nfl,nhl) to capture some leagues and leave the rest
//
// Plain Node (no bash), so it runs the same in PowerShell, cmd or a POSIX shell.

import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

// Keep in sync with lib/leagues.ts (tests/capture-script.test.ts checks this).
const BASE = "https://site.api.espn.com/apis/site/v2/sports/";
const LEAGUES = {
  nfl: "football/nfl/scoreboard",
  nba: "basketball/nba/scoreboard",
  nhl: "hockey/nhl/scoreboard",
  mlb: "baseball/mlb/scoreboard",
  ncaaf: "football/college-football/scoreboard?groups=80&limit=300",
  ncaam: "basketball/mens-college-basketball/scoreboard?groups=50&limit=300",
};

const args = new Set(process.argv.slice(2));
const demo = args.has("--demo");
const raw = args.has("--raw");
const onlyArg = [...args].find((a) => a.startsWith("--only="));
const only = onlyArg
  ? new Set(onlyArg.slice("--only=".length).split(","))
  : null;
for (const id of only ?? []) {
  if (!(id in LEAGUES)) {
    console.error(
      `Unknown league "${id}". Known: ${Object.keys(LEAGUES).join(", ")}`,
    );
    process.exit(1);
  }
}

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const outDir = path.join(root, "fixtures", demo ? "demo" : "espn");

const pad = (n) => String(n).padStart(2, "0");
const now = new Date();
const stamp = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}`;

// Fields that make up most of the payload and that the adapter does not use.
const DROP = {
  event: ["weather"],
  competition: [
    "leaders",
    "headlines",
    "highlights",
    "odds",
    "tickets",
    "venue",
    "geoBroadcasts",
    "format",
    "groups",
  ],
  competitor: ["leaders", "statistics", "linescores", "probables"],
  team: ["links", "venue"],
  status: ["featuredAthletes"],
};

function omit(obj, keys) {
  if (!obj || typeof obj !== "object") return obj;
  for (const k of keys) delete obj[k];
  return obj;
}

function prune(json) {
  for (const league of json.leagues ?? []) delete league.calendar;
  for (const event of json.events ?? []) {
    omit(event, DROP.event);
    omit(event.status, DROP.status);
    for (const comp of event.competitions ?? []) {
      omit(comp, DROP.competition);
      omit(comp.status, DROP.status);
      // Baseball's outs and runners are read; batter, pitcher and the last
      // play are not.
      if (comp.situation) {
        const { outs, onFirst, onSecond, onThird } = comp.situation;
        comp.situation = { outs, onFirst, onSecond, onThird };
      }
      for (const c of comp.competitors ?? []) {
        omit(c, DROP.competitor);
        omit(c.team, DROP.team);
      }
    }
  }
  return json;
}

function summarize(json) {
  const states = {};
  for (const e of json.events ?? []) {
    const s = e.status?.type?.state ?? "?";
    states[s] = (states[s] ?? 0) + 1;
  }
  return Object.entries(states)
    .map(([s, n]) => `${s}:${n}`)
    .join(" ");
}

await mkdir(outDir, { recursive: true });

let failed = 0;
const results = await Promise.allSettled(
  Object.entries(LEAGUES)
    .filter(([league]) => !only || only.has(league))
    .map(async ([league, p]) => {
      const res = await fetch(BASE + p, { signal: AbortSignal.timeout(15000) });
      if (!res.ok) throw new Error(`${league}: HTTP ${res.status}`);
      const json = await res.json();
      if (!raw) prune(json);
      const file = path.join(
        outDir,
        demo ? `${league}.json` : `${league}-${stamp}.json`,
      );
      await writeFile(file, JSON.stringify(json) + "\n", "utf8");
      return `${league.padEnd(6)} ${String(json.events?.length ?? 0).padStart(4)} events (${summarize(json)}) -> ${path.relative(root, file)}`;
    }),
);

for (const r of results) {
  if (r.status === "fulfilled") console.log(r.value);
  else {
    failed++;
    console.error(`FAILED ${r.reason?.message ?? r.reason}`);
  }
}
if (failed) process.exitCode = 1;
